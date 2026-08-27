import { useEffect, useRef, useState } from "react";
import { FaCamera, FaTrash } from "react-icons/fa";

const ProfilePhoto = ({ name, imageUrl = "", onChange, onRemove, disabled = false }) => {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(imageUrl);
  const [error, setError] = useState("");
  const initials = name?.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "S";

  useEffect(() => setPreview(imageUrl), [imageUrl]);

  const handleFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type)) { setError("Use a JPG, JPEG, or PNG image."); event.target.value = ""; return; }
    if (file.size > 5 * 1024 * 1024) { setError("Profile photos must be 5 MB or smaller."); event.target.value = ""; return; }
    setError("");
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result);
    reader.readAsDataURL(file);
    onChange(file);
  };

  const remove = () => { setPreview(""); setError(""); if (inputRef.current) inputRef.current.value = ""; onRemove(); };

  return <div className="profile-photo-uploader">
    <button className="profile-photo-preview" type="button" onClick={() => inputRef.current?.click()} disabled={disabled} aria-label="Choose profile photo">
      {preview ? <img src={preview} alt={`${name || "Profile"} profile`} /> : <span>{initials}</span>}
      <i><FaCamera aria-hidden="true" /></i>
    </button>
    <div className="profile-photo-copy"><strong>{preview ? "Profile photo" : "Profile photo"}</strong><span>JPG, JPEG, or PNG · Max 5 MB</span><div><button className="outline-btn" type="button" onClick={() => inputRef.current?.click()} disabled={disabled}>{preview ? "Change Photo" : "Upload Photo"}</button>{preview && <button className="photo-remove" type="button" onClick={remove} disabled={disabled}><FaTrash aria-hidden="true" /> Remove</button>}</div></div>
    <input ref={inputRef} hidden type="file" accept="image/jpeg,image/png" onChange={handleFile} />
    {error && <p className="field-error">{error}</p>}
  </div>;
};

export default ProfilePhoto;
