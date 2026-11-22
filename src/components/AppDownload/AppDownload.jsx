import { assets } from "../../assets/frontend/assets";
import "../AppDownload/appDownload.css";

const AppDownload = () => {
  return (
    <>
      <div className="app-download" id="app-download">
        <p>
          For Better Experience Download<br/>HungerPoint App
        </p>
        <div className="app-download-plateforms">
          <a href="https://www.apple.com/app-store/" target="_blank" rel="noreferrer" aria-label="Download on the App Store"><img src={assets.app_store} alt="" /></a>
          <a href="https://play.google.com/store" target="_blank" rel="noreferrer" aria-label="Get it on Google Play"><img src={assets.play_store} alt="" /></a>
        </div>
      </div>
    </>
  );
};

export default AppDownload;
