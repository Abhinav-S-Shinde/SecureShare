import { useEffect } from "react";
import { Route, Routes } from "react-router-dom";
import { useDispatch } from "react-redux";
import { loadUserFromStorage } from "./redux/slice/auth/authSlice";
import Login from "./components/Login";
import Signup from "./components/Signup";
import Dashboard from "./components/Dashboard/Dashboard";
import RequireAuth from "./components/Auth/RequireAuth";
import NoRequireAuth from "./components/Auth/NotRequireAuth";
import Download from "./components/Download";
import GuestHomePage from "./components/Guest/GuestHomePage";
import GuestHome from "./components/Guest/Download/GuestHome";

function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(loadUserFromStorage());
  }, [dispatch]);

  return (
    <Routes>
      <Route element={<RequireAuth />}>
        <Route path="/dashboard" element={<Dashboard />} />
      </Route>

      <Route element={<NoRequireAuth />}>
        <Route path="/" element={<GuestHomePage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/f/:shortCode" element={<Download />} />
        <Route path="/g/:shortCode" element={<GuestHome />} />
      </Route>
    </Routes>
  );
}

export default App;
