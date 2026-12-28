import { File } from '../models/file.models.js';
import { GuestFile } from '../models/guestFile.models.js';
import {
  uploadToStorage,
  getSignedDownloadUrl,
  deleteFromStorage,
} from "../config/supabase.js";
import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";
import shortid from "shortid";
import QRCode from "qrcode";
import { User } from '../models/user.models.js';
import path from "path";

const parseMaxDownloads = (raw) => {
  if (raw === undefined || raw === null || raw === '' || raw === 'unlimited') {
    return { value: null };
  }
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1) {
    return { error: 'Download limit must be a positive integer or unlimited' };
  }
  return { value: parsed };
};

const isDownloadLimitReached = (file) =>
  file.maxDownloads !== null &&
  file.maxDownloads !== undefined &&
  file.downloadedContent >= file.maxDownloads;

const MAX_FAILED_PASSWORD_ATTEMPTS = 5;
const PASSWORD_LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

const sendPasswordLockedResponse = (res, lockedUntil, justLocked = false) => {
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((new Date(lockedUntil).getTime() - Date.now()) / 1000)
  );
  const minutesRemaining = Math.max(1, Math.ceil(retryAfterSeconds / 60));
  res.set("Retry-After", String(retryAfterSeconds));
  return res.status(429).json({
    success: false,
    error: justLocked
      ? `Too many failed password attempts. This file is temporarily locked for ${minutesRemaining} minute(s).`
      : `This file is temporarily locked due to repeated failed password attempts. Try again in ${minutesRemaining} minute(s).`,
    retryAfterSeconds,
  });
};

const recordFailedPasswordAttempt = async (Model, file) => {
  const now = new Date();
  const previousLockExpired =
    file.passwordLockedUntil && file.passwordLockedUntil <= now;

  // Atomically increment failed attempts (or restart from 1 after an expired lock)
  const updated = previousLockExpired
    ? await Model.findOneAndUpdate(
      { _id: file._id },
      { $set: { failedPasswordAttempts: 1, passwordLockedUntil: null } },
      { new: true }
    )
    : await Model.findOneAndUpdate(
      { _id: file._id },
      { $inc: { failedPasswordAttempts: 1 } },
      { new: true }
    );

  const attempts = updated?.failedPasswordAttempts ?? 1;
  if (attempts >= MAX_FAILED_PASSWORD_ATTEMPTS) {
    const lockedUntil = new Date(Date.now() + PASSWORD_LOCKOUT_MS);
    await Model.updateOne(
      { _id: file._id },
      { $set: { failedPasswordAttempts: 0, passwordLockedUntil: lockedUntil } }
    );
    return { locked: true, lockedUntil, attemptsRemaining: 0 };
  }

  return {
    locked: false,
    lockedUntil: null,
    attemptsRemaining: Math.max(0, MAX_FAILED_PASSWORD_ATTEMPTS - attempts),
  };
};

const claimDownloadSlot = async (Model, filter, { resetPasswordLock = false } = {}) => {
  const update = { $inc: { downloadedContent: 1 } };
  if (resetPasswordLock) {
    update.$set = { failedPasswordAttempts: 0, passwordLockedUntil: null };
  }

  const updated = await Model.findOneAndUpdate(
    {
      ...filter,
      status: 'active',
      $or: [
        { maxDownloads: null },
        { maxDownloads: { $exists: false } },
        { $expr: { $lt: ['$downloadedContent', '$maxDownloads'] } },
      ],
    },
    update,
    { new: true }
  );

  if (!updated) {
    return null;
  }

  if (isDownloadLimitReached(updated)) {
    await Model.updateOne({ _id: updated._id }, { $set: { status: 'expired' } });
    updated.status = 'expired';
  }

  return updated;
};

const uploadFiles = async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'No files uploaded' });
  }

  const { isPassword, password, hasExpiry, expiresAt, maxDownloads } = req.body;
  const parsedLimit = parseMaxDownloads(maxDownloads);
  if (parsedLimit.error) {
    return res.status(400).json({ error: parsedLimit.error });
  }
  const userId = req.user?.userId || req.body.userId;

  try {
    const savedFiles = [];
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    for (const file of req.files) {
      const originalName = file.originalname;
      const extension = path.extname(originalName);
      const uniqueSuffix = shortid.generate();
      const finalFileName = `${originalName.replace(/\s+/g, '_')}_${uniqueSuffix}${extension}`;

      const fileUrl = await uploadToStorage({
        key: `file-share-app/${finalFileName}`,
        body: file.buffer,
        contentType: file.mimetype,
      });
      const shortCode = shortid.generate();

      const fileObj = {
        path: fileUrl,
        name: finalFileName,
        type: file.mimetype,
        size: file.size,
        hasExpiry: hasExpiry === 'true',
        expiresAt: hasExpiry === 'true'
          ? new Date(Date.now() + expiresAt * 3600000)
          : new Date(Date.now() + 10 * 24 * 3600000),
        maxDownloads: parsedLimit.value,
        status: 'active',
        shortUrl: `/f/${shortCode}`,
        createdBy: userId,
      };

      if (isPassword === 'true') {
        const hashedPassword = await bcrypt.hash(password, 10);
        fileObj.password = hashedPassword;
        fileObj.isPasswordProtected = true;
      }

      const newFile = new File(fileObj);
      const savedFile = await newFile.save();
      savedFiles.push(savedFile);

      // Update user stats
      user.totalUploads += 1;
      if (file.mimetype.startsWith('image/')) user.imageCount += 1;
      else if (file.mimetype.startsWith('video/')) user.videoCount += 1;
      else if (file.mimetype.startsWith('application/')) user.documentCount += 1;
    }

    await user.save();

    return res.status(201).json({
      message: "Files uploaded successfully",
      fileIds: savedFiles.map(f => f._id),
    });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({ message: "File upload failed" });
  }
};

const uploadFilesGuest = async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'No files uploaded' });
  }

  const { isPassword, password, hasExpiry, expiresAt, maxDownloads } = req.body;
  const parsedLimit = parseMaxDownloads(maxDownloads);
  if (parsedLimit.error) {
    return res.status(400).json({ error: parsedLimit.error });
  }

  try {
    const savedFiles = [];


    for (const file of req.files) {
      const originalName = file.originalname;
      const extension = path.extname(originalName);
      const uniqueSuffix = shortid.generate();
      const finalFileName = `${originalName.replace(/\s+/g, '_')}_${uniqueSuffix}${extension}`;

      const fileUrl = await uploadToStorage({
        key: `file-share-app/${finalFileName}`,
        body: file.buffer,
        contentType: file.mimetype,
      });
      const shortCode = shortid.generate();

      const username = shortid.generate();

      const fileObj = {
        path: fileUrl,
        name: finalFileName,
        type: file.mimetype,
        size: file.size,
        hasExpiry: hasExpiry === 'true',
        expiresAt: hasExpiry === 'true'
          ? new Date(Date.now() + expiresAt * 3600000)
          : new Date(Date.now() + 10 * 24 * 3600000),
        maxDownloads: parsedLimit.value,
        status: 'active',
        shortUrl: `/g/${shortCode}`,
        createdBy: `guest_${username}`,
      };

      if (isPassword === 'true') {
        const hashedPassword = await bcrypt.hash(password, 10);
        fileObj.password = hashedPassword;
        fileObj.isPasswordProtected = true;
      }

      const newFile = new GuestFile(fileObj);
      const savedFile = await newFile.save();
      savedFiles.push(savedFile);
    }


    return res.status(201).json({
      message: "Files uploaded successfully",
      files: savedFiles.map(f => ({
        id: f._id,
        name: f.name,
        size: f.size,
        type: f.type,
        path: f.path,
        isPasswordProtected: f.isPasswordProtected,
        expiresAt: f.expiresAt,
        downloadedContent: f.downloadedContent,
        maxDownloads: f.maxDownloads,
        status: f.status,
        shortUrl: f.shortUrl,
        createdAt: f.createdAt,
        updatedAt: f.updatedAt
      }))
    });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({ message: "File upload failed" });
  }
};


const downloadInfo = async (req, res) => {
  const { shortCode } = req.params;

  try {
    const file = await File.findOne({ shortUrl: `/f/${shortCode}` });
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    if (isDownloadLimitReached(file)) {
      if (file.status !== 'expired') {
        file.status = 'expired';
        await file.save();
      }
      return res.status(410).json({ error: 'This file has reached its download limit and is no longer available' });
    }

    if (file.status !== 'active') {
      return res.status(403).json({ error: 'This file is not available for download' });
    }

    if (file.expiresAt && new Date(file.expiresAt) < new Date()) {
      return res.status(410).json({ error: 'This file has expired' });
    }

    let downloadUrl = null;
    let activeFile = file;
    if (!file.isPasswordProtected) {
      activeFile = await claimDownloadSlot(File, { _id: file._id });
      if (!activeFile) {
        return res.status(410).json({ error: 'This file has reached its download limit and is no longer available' });
      }

      downloadUrl = await getSignedDownloadUrl({
        key: `file-share-app/${activeFile.name}`,
        fileName: activeFile.name,
        expiresIn: 24 * 60 * 60,
      }); // 24 hours

      // Update user download count
      const user = await User.findById(activeFile.createdBy);
      if (user) {
        user.totalDownloads += 1;
        await user.save();
      }
    }

    const uploader = await User.findById(activeFile.createdBy).select("fullname");

    return res.status(200).json({
      downloadUrl,
      id: activeFile._id,
      name: activeFile.name,
      size: activeFile.size,
      type: activeFile.type || 'file',
      path: activeFile.isPasswordProtected ? null : activeFile.path,
      isPasswordProtected: activeFile.isPasswordProtected || false,
      expiresAt: activeFile.expiresAt || null,
      status: activeFile.status || 'active',
      shortUrl: activeFile.shortUrl,
      downloadedContent: activeFile.downloadedContent,
      maxDownloads: activeFile.maxDownloads ?? null,
      uploadedBy: uploader?.fullname || 'Unknown',
      createdAt: activeFile.createdAt,
      updatedAt: activeFile.updatedAt
    });

  } catch (error) {
    console.error("Download error:", error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};

const guestDownloadInfo = async (req, res) => {

  const { shortCode } = req.params;

  try {
    const file = await GuestFile.findOne({ shortUrl: `/g/${shortCode}` });
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }
    if (isDownloadLimitReached(file)) {
      if (file.status !== 'expired') {
        file.status = 'expired';
        await file.save();
      }
      return res.status(410).json({ error: 'This file has reached its download limit and is no longer available' });
    }
    if (file.status !== 'active') {
      return res.status(403).json({ error: 'This file is not available for download' });
    }
    if (file.expiresAt && new Date(file.expiresAt) < new Date()) {
      return res.status(410).json({ error: 'This file has expired' });
    }
    let downloadUrl = null;
    let activeFile = file;
    if (!file.isPasswordProtected) {
      activeFile = await claimDownloadSlot(GuestFile, { _id: file._id });
      if (!activeFile) {
        return res.status(410).json({ error: 'This file has reached its download limit and is no longer available' });
      }

      downloadUrl = await getSignedDownloadUrl({
        key: `file-share-app/${activeFile.name}`,
        fileName: activeFile.name,
        expiresIn: 24 * 60 * 60,
      });
    }

    return res.status(200).json({
      downloadUrl,
      id: activeFile._id,
      name: activeFile.name,
      size: activeFile.size,
      type: activeFile.type || 'file',
      path: activeFile.isPasswordProtected ? null : activeFile.path,
      isPasswordProtected: activeFile.isPasswordProtected || false,
      expiresAt: activeFile.expiresAt || null,
      status: activeFile.status || 'active',
      shortUrl: activeFile.shortUrl,
      downloadedContent: activeFile.downloadedContent,
      maxDownloads: activeFile.maxDownloads ?? null,
      uploadedBy: activeFile.createdBy,
      createdAt: activeFile.createdAt,
      updatedAt: activeFile.updatedAt
    });

  } catch (error) {
    console.error("Download error:", error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};



const downloadFile = async (req, res) => {
  const { fileId } = req.params;
  const { password } = req.body;
  try {
    const file = await File.findById(fileId);
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    if (file.status !== 'active') {
      return res.status(403).json({ error: 'This file is not available for download' });
    }

    if (file.expiresAt && new Date(file.expiresAt) < new Date()) {
      return res.status(410).json({ error: 'This file has expired' });
    }

    if (isDownloadLimitReached(file)) {
      if (file.status !== 'expired') {
        file.status = 'expired';
        await file.save();
      }
      return res.status(410).json({ error: 'This file has reached its download limit and is no longer available' });
    }

    if (file.isPasswordProtected) {
      if (!password) {
        return res.status(401).json({ error: 'Password required' });
      }

      const isMatch = await bcrypt.compare(password, file.password);
      if (!isMatch) {
        return res.status(403).json({ error: 'Incorrect password' });
      }
    }

    const activeFile = await claimDownloadSlot(File, { _id: file._id });
    if (!activeFile) {
      return res.status(410).json({ error: 'This file has reached its download limit and is no longer available' });
    }

    const downloadUrl = await getSignedDownloadUrl({
      key: `file-share-app/${activeFile.name}`,
      fileName: activeFile.name,
      expiresIn: 24 * 60 * 60,
    });
    if (!downloadUrl) {
      return res.status(500).json({ error: 'Error generating download URL' });
    }

    // Update user download count
    const user = await User.findById(activeFile.createdBy);
    if (user) {
      user.totalDownloads += 1;
      await user.save();
    }

    return res.status(200).json({ downloadUrl });


  } catch (error) {
    console.error("Download error:", error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}


const deleteFile = async (req, res) => {
  const { fileId } = req.params;

  try {
    const file = await File.findById(fileId);

    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    if (file.createdBy.toString() !== req.user?.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    if (file.status === 'deleted') {
      return res.status(400).json({ error: 'File already deleted' });
    }

    await deleteFromStorage(`file-share-app/${file.name}`);

    await File.deleteOne({ _id: fileId });

    return res.status(200).json({ message: 'File deleted successfully' });
  } catch (error) {
    console.error("Delete error:", error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }

}

const updateFileStatus = async (req, res) => {
  const { fileId } = req.params;
  const { status } = req.body;

  try {

    if (!['active', 'inactive', 'expired'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const file = await File.findById(fileId);

    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    if (file.createdBy.toString() !== req.user?.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    if (file.status === status) {
      return res.status(400).json({ error: 'File already has this status' });
    }

    file.status = status;
    await file.save();

    return res.status(200).json({ message: 'File status updated successfully' });
  } catch (error) {
    console.error("Update error:", error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}

const updateFileExpiry = async (req, res) => {
  const fileId = req.params.fileId || req.body.fileId;
  const { expiresAt } = req.body;

  try {
    const file = await File.findById(fileId);
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }
    if (file.createdBy.toString() !== req.user?.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    if (expiresAt) {
      file.expiresAt = new Date(Date.now() + expiresAt * 3600000); // Convert hours to milliseconds
    }

    await file.save();

    return res.status(200).json({ message: 'File expiry updated successfully' });
  } catch (error) {
    console.error("Update error:", error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}

const updateAllFileExpiry = async (req, res) => {
  try {
    const files = await File.find({ createdBy: req.user?.userId });
    if (!files || files.length === 0) {
      return res.status(404).json({ error: 'No files found' });
    }

    const updatedFiles = [];
    for (const file of files) {
      if (file.status === 'deleted') continue; // Skip deleted files
      if (file?.expiresAt && new Date(file.expiresAt) < new Date()) {
        file.status = 'expired';
        file.hasExpiry = true; // Keep this if expired files should still have expiry set
      } else {
        file.expiresAt = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000); // 10 days from now
        file.hasExpiry = true;
      }
      await file.save();
      updatedFiles.push(file);
    }

    return res.status(200).json({ message: 'All file expiries updated successfully', files: updatedFiles });
  } catch (error) {
    console.error("Update all expiry error:", error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}



const updateFilePassword = async (req, res) => {
  const fileId = req.params.fileId || req.body.fileId;
  const newPassword = req.body.newPassword || req.body.password;

  try {
    const file = await File.findById(fileId);
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }
    if (file.createdBy.toString() !== req.user?.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    if (!newPassword) {
      return res.status(400).json({ error: 'New password is required' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    file.password = hashedPassword;
    file.isPasswordProtected = true;
    await file.save();

    return res.status(200).json({ message: 'File password updated successfully' });

  } catch (error) {
    console.error("Update password error:", error);
    return res.status(500).json({ error: "Error updating file password" });
  }
};


const searchFiles = async (req, res) => {
  const { query } = req.query; // Search query string

  try {
    if (!query || typeof query !== 'string') {
      return res.status(400).json({ message: 'Search query is required' });
    }
    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const files = await File.find({
      createdBy: req.user?.userId,
      name: { $regex: escapedQuery, $options: 'i' }, // Case-insensitive search
    });

    if (!files.length) {
      return res.status(404).json({ message: 'No files found' });
    }

    return res.status(200).json(files);

  } catch (error) {
    console.error("Search error:", error);
    return res.status(500).json({ error: "Error searching files" });
  }
};

const showUserFiles = async (req, res) => {
  const userId = req.params.userId || req.query.userId || req.user?.userId;
  if (!userId) {
    return res.status(400).json({ error: 'userId is required' });
  }
  if (req.user?.userId !== userId) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  try {
    const files = await File.find({ createdBy: userId });

    if (!files.length) {
      return res.status(404).json({ message: 'No files found' });
    }

    return res.status(200).json(files);

  } catch (error) {
    console.error("List files error:", error);
    return res.status(500).json({ error: "Error fetching user files" });
  }
};

const getFileDetails = async (req, res) => {
  const { fileId } = req.params;

  try {
    const file = await File.findById(fileId);
    if (!file) {
      return res.status(404).json({ message: 'File not found' });
    }
    return res.status(200).json(file);
  }
  catch (error) {
    console.error("Get file details error:", error);
    return res.status(500).json({ error: "Error fetching file details" });
  }
}

const generateShareShortenLink = async (req, res) => {
  const { fileId } = req.body;
  try {
    const file = await File.findById(fileId);
    if (!file) return res.status(404).json({ error: 'File not found' });

    const shortCode = shortid.generate();
    file.shortUrl = `${process.env.BASE_URL}/f/${shortCode}`;
    await file.save();

    res.status(200).json({ shortUrl: file.shortUrl });
  } catch (error) {
    console.error('Shorten link error:', error);
    res.status(500).json({ error: 'Error generating short link' });
  }
};

const sendLinkEmail = async (req, res) => {
  const { fileId, email } = req.body;
  try {
    const file = await File.findById(fileId);
    if (!file) return res.status(404).json({ error: 'File not found' });

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS
      }
    });

    const mailOptions = {
      from: `"File Share App" <${process.env.MAIL_USER}>`,
      to: email,
      subject: 'Your Shared File Link',
      html: `
    <div style="font-family: Arial, sans-serif; line-height: 1.6;">
      <h2>📎 You've received a file!</h2>
      <p>Hello,</p>
      <p>You have been sent a file using <strong>File Share App</strong>.</p>
      <p><strong>File Name:</strong> ${file.name}</p>
      <p><strong>File Type:</strong> ${file.type}</p>
      <p><strong>Size:</strong> ${(file.size / 1024).toFixed(2)} KB</p>
      <p><strong>Download Link:</strong></p>
      <p><a href="${file.path}" target="_blank" style="color: #3366cc;">Click here to download your file</a></p>
      ${file.expiresAt
          ? `<p><strong>Note:</strong> This link will expire on <strong>${new Date(
            file.expiresAt
          ).toLocaleString()}</strong>.</p>`
          : ''
        }
      <p>Thank you for using File Share App!</p>
    </div>
  `
    };


    await transporter.sendMail(mailOptions);
    res.status(200).json({ message: 'Link sent successfully' });
  } catch (error) {
    console.error('Resend link error:', error);
    res.status(500).json({ error: 'Error resending link' });
  }
};

const generateQR = async (req, res) => {
  const { fileId } = req.params;

  try {
    const file = await File.findById(fileId);
    if (!file) return res.status(404).json({ error: 'File not found' });

    const fileUrl = file.path;

    const qrDataUrl = await QRCode.toDataURL(fileUrl);

    res.status(200).json({ qr: qrDataUrl });
  } catch (error) {
    console.error('QR generation error:', error);
    res.status(500).json({ error: 'Failed to generate QR code' });
  }
};

const getDownloadCount = async (req, res) => {
  const { fileId } = req.params;

  try {
    const file = await File.findById(fileId);
    if (!file) return res.status(404).json({ error: 'File not found' });
    res.status(200).json({ downloadCount: file.downloadedContent });
  }
  catch (error) {
    console.error('Get download count error:', error);
    res.status(500).json({ error: 'Failed to get download count' });
  }
}


const resolveShareLink = async (req, res) => {
  const { code } = req.params;

  try {
    const file = await File.findOne({
      shortUrl: { $in: [`/f/${code}`, `${process.env.BASE_URL}/f/${code}`] },
    });

    if (!file) {
      return res.status(404).json({ error: "Invalid or expired link" });
    }

    // Check expiry
    if (file.expiresAt && new Date() > file.expiresAt) {
      file.status = "expired";
      await file.save();
      return res.status(410).json({ error: "This file has expired." });
    }

    if (file.status !== "active" || isDownloadLimitReached(file)) {
      if (file.status !== "expired" && isDownloadLimitReached(file)) {
        file.status = "expired";
        await file.save();
      }
      return res.status(410).json({ error: "This file has reached its download limit." });
    }

    return res.status(200).json({
      fileId: file._id,
      name: file.name,
      size: file.size,
      type: file.type || "file", // fallback if missing
      previewUrl: file.path,
      isPasswordProtected: file.isPasswordProtected || false,
      expiresAt: file.expiresAt || null,
      downloadedContent: file.downloadedContent,
      maxDownloads: file.maxDownloads ?? null,
      status: file.status || "active",
    });
  } catch (error) {
    console.error("Error resolving share link:", error);
    res.status(500).json({ error: "Server error" });
  }
};

const verifyFilePassword = async (req, res) => {
  const { shortCode, password } = req.body;

  try {
    const file = await File.findOne({ shortUrl: `/f/${shortCode}` });
    if (!file || !file.isPasswordProtected)
      return res.status(400).json({ success: false, error: "File not protected or not found" });

    if (file.status !== 'active' || isDownloadLimitReached(file)) {
      return res.status(410).json({ success: false, error: "This file has reached its download limit and is no longer available" });
    }

    if (file.expiresAt && new Date(file.expiresAt) < new Date()) {
      return res.status(410).json({ success: false, error: "This file has expired" });
    }

    if (file.passwordLockedUntil && file.passwordLockedUntil > new Date()) {
      return sendPasswordLockedResponse(res, file.passwordLockedUntil);
    }

    if (typeof password !== 'string' || !password) {
      return res.status(400).json({ success: false, error: "Password is required" });
    }

    const isMatch = await bcrypt.compare(password, file.password);
    if (!isMatch) {
      const attempt = await recordFailedPasswordAttempt(File, file);
      if (attempt.locked) {
        return sendPasswordLockedResponse(res, attempt.lockedUntil, true);
      }
      return res.status(401).json({
        success: false,
        error: `Incorrect password. ${attempt.attemptsRemaining} attempt(s) remaining before temporary lockout.`,
        attemptsRemaining: attempt.attemptsRemaining,
      });
    }

    const activeFile = await claimDownloadSlot(File, { _id: file._id }, { resetPasswordLock: true });
    if (!activeFile) {
      return res.status(410).json({ success: false, error: "This file has reached its download limit and is no longer available" });
    }

    const downloadUrl = await getSignedDownloadUrl({
      key: `file-share-app/${activeFile.name}`,
      fileName: activeFile.name,
      expiresIn: 24 * 60 * 60,
    });

    const user = await User.findById(activeFile.createdBy);
    if (user) {
      user.totalDownloads += 1;
      await user.save();
    }

    return res.status(200).json({
      success: true,
      message: "Password verified",
      downloadUrl,
      path: activeFile.path,
      downloadedContent: activeFile.downloadedContent,
      maxDownloads: activeFile.maxDownloads ?? null,
      status: activeFile.status,
    });
  } catch (error) {
    console.error("Password verification error:", error);
    res.status(500).json({ success: false, error: "Server error" });
  }
};

const verifyGuestFilePassword = async (req, res) => {
  const { shortCode, password } = req.body;
  try {
    const file = await GuestFile.findOne({ shortUrl: `/g/${shortCode}` });
    if (!file || !file.isPasswordProtected)
      return res.status(400).json({ success: false, error: "File not protected or not found" });

    if (file.status !== 'active' || isDownloadLimitReached(file)) {
      return res.status(410).json({ success: false, error: "This file has reached its download limit and is no longer available" });
    }

    if (file.expiresAt && new Date(file.expiresAt) < new Date()) {
      return res.status(410).json({ success: false, error: "This file has expired" });
    }

    if (file.passwordLockedUntil && file.passwordLockedUntil > new Date()) {
      return sendPasswordLockedResponse(res, file.passwordLockedUntil);
    }

    if (typeof password !== 'string' || !password) {
      return res.status(400).json({ success: false, error: "Password is required" });
    }

    const isMatch = await bcrypt.compare(password, file.password);
    if (!isMatch) {
      const attempt = await recordFailedPasswordAttempt(GuestFile, file);
      if (attempt.locked) {
        return sendPasswordLockedResponse(res, attempt.lockedUntil, true);
      }
      return res.status(401).json({
        success: false,
        error: `Incorrect password. ${attempt.attemptsRemaining} attempt(s) remaining before temporary lockout.`,
        attemptsRemaining: attempt.attemptsRemaining,
      });
    }

    const activeFile = await claimDownloadSlot(GuestFile, { _id: file._id }, { resetPasswordLock: true });
    if (!activeFile) {
      return res.status(410).json({ success: false, error: "This file has reached its download limit and is no longer available" });
    }

    const downloadUrl = await getSignedDownloadUrl({
      key: `file-share-app/${activeFile.name}`,
      fileName: activeFile.name,
      expiresIn: 24 * 60 * 60,
    });

    return res.status(200).json({
      success: true,
      message: "Password verified",
      downloadUrl,
      path: activeFile.path,
      downloadedContent: activeFile.downloadedContent,
      maxDownloads: activeFile.maxDownloads ?? null,
      status: activeFile.status,
    });
  } catch (error) {
    console.error("Guest file password verification error:", error);
    res.status(500).json({ success: false, error: "Server error" });
  }
}

const getUserFiles = async (req, res) => {

  const { userId } = req.params;
  if (req.user?.userId !== userId) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  try {
    const files = await File.find({ createdBy: userId });

    if (!files.length) {
      return res.status(404).json({ message: 'No files found' });
    }

    return res.status(200).json(files);

  } catch (error) {
    console.error("List files error:", error);
    return res.status(500).json({ error: "Error fetching user files" });
  }
}



export {
  uploadFiles,
  downloadFile,
  deleteFile,
  updateFileStatus,
  updateFileExpiry,
  updateFilePassword,
  searchFiles,
  showUserFiles,
  getFileDetails,
  generateShareShortenLink,
  sendLinkEmail,
  generateQR,
  getDownloadCount,
  resolveShareLink,
  verifyFilePassword,
  getUserFiles,
  updateAllFileExpiry,
  downloadInfo,
  uploadFilesGuest,
  guestDownloadInfo,
  verifyGuestFilePassword
};