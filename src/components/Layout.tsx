import { signOut } from "firebase/auth";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { useMuted } from "../games/engine/hooks";
import { setMuted } from "../games/engine/sound";
import { auth } from "../lib/firebase";

export function Layout() {
  const { profile, profileError } = useAuth();
  const muted = useMuted();

  return (
    <div className="app">
      <header className="topbar">
        <NavLink to="/" className="brand">
          🧠 Brain Gym <span className="brand-sub">Pixel Pals</span>
        </NavLink>
        <nav>
          <NavLink to="/" end>
            Games
          </NavLink>
          <NavLink to="/leaderboard">Leaderboard</NavLink>
        </nav>
        <div className="user">
          {profile?.photoURL ? (
            <img
              src={profile.photoURL}
              alt=""
              className="avatar"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="avatar placeholder">
              {profile?.displayName?.[0]?.toUpperCase() ?? "?"}
            </span>
          )}
          <span className="user-name">{profile?.displayName}</span>
          <button
            className="btn small ghost icon-btn"
            onClick={() => setMuted(!muted)}
            aria-label={muted ? "Turn sound on" : "Turn sound off"}
            title={muted ? "Sound off" : "Sound on"}
          >
            {muted ? "🔇" : "🔊"}
          </button>
          <button className="btn small ghost" onClick={() => signOut(auth)}>
            Sign out
          </button>
        </div>
      </header>
      {profileError && (
        <div className="banner error">
          {profileError} Scores may not save until this is fixed.
        </div>
      )}
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
