import { createClient } from "@supabase/supabase-js";

const getSupabaseClient = () => {
  const rawUrl = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!rawUrl || !key) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment variables"
    );
  }

  let url;
  try {
    url = new URL(rawUrl).origin;
  } catch {
    throw new Error("Invalid SUPABASE_URL format in environment variables");
  }

  return createClient(url, key, {
    auth: { persistSession: false },
  });
};

const getBucketName = () => process.env.SUPABASE_BUCKET_NAME || "vaultshare-files";

export const uploadToStorage = async ({ key, body, contentType }) => {
  const supabase = getSupabaseClient();
  const bucket = getBucketName();

  const { error } = await supabase.storage.from(bucket).upload(key, body, {
    contentType,
    upsert: true,
  });

  if (error) {
    throw new Error(`Supabase upload failed: ${error.message}`);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(key);
  return data.publicUrl;
};

export const getSignedDownloadUrl = async ({
  key,
  fileName,
  expiresIn = 24 * 60 * 60,
}) => {
  const supabase = getSupabaseClient();
  const bucket = getBucketName();

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(key, expiresIn, {
      download: fileName || true,
    });

  if (error || !data?.signedUrl) {
    throw new Error(
      `Supabase signed URL failed: ${error?.message || "No URL returned"}`
    );
  }

  return data.signedUrl;
};

export const deleteFromStorage = async (key) => {
  const supabase = getSupabaseClient();
  const bucket = getBucketName();

  const { error } = await supabase.storage.from(bucket).remove([key]);
  if (error) {
    throw new Error(`Supabase delete failed: ${error.message}`);
  }
};
