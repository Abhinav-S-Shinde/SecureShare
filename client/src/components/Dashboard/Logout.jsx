import { useDispatch } from "react-redux";
import { logoutUser } from "../../redux/slice/auth/authSlice";
import { useEffect } from "react";

const Logout = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    const logoutUserFromStorage = async () => {
      await dispatch(logoutUser());
      window.location.href = "/login";
    };
    logoutUserFromStorage();
  }, [dispatch]);

  return (
    <div className="flex items-center justify-center py-24 text-[var(--secondary-text)] text-sm">
      Signing out...
    </div>
  );
};

export default Logout;
