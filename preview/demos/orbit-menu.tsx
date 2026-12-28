"use client";

import { useState } from "react";
import { Download, Heart, Plus, RotateCcw, Share2, Trash2 } from "lucide-react";
import { OrbitMenu } from "../../registry/uiora/orbit-menu/orbit-menu";
import "./orbit-menu.demo.css";

export function PhotoActions() {
  const [menuKey, setMenuKey] = useState(0);
  const [message, setMessage] = useState("Tap or drag to choose an action.");
  const reset = () => {
    setMenuKey((current) => current + 1);
    setMessage("Tap or drag to choose an action.");
  };
  return (
    <div className="om-demo">
      <div className="om-demo-stage">
        <article className="om-demo-card">
          <img src="/media/photos/house-red.webp" alt="Red house against a clear sky" />
          <div className="om-demo-copy">
            <span className="om-demo-avatar" aria-hidden="true" />
            <div>
              <h3>House above the pines</h3>
              <p>Morgan Hale · Finland</p>
            </div>
          </div>
          <p className="om-demo-count">128 likes</p>
        </article>
        <div className="om-demo-trigger">
          <OrbitMenu
            key={menuKey}
            label="Photo actions"
            onAction={(id) =>
              setMessage(
                id === "like"
                  ? "Liked."
                  : id === "album"
                    ? "Added to Summer trips."
                    : id === "share"
                      ? "Share panel opened."
                      : id === "download"
                        ? "Download started."
                        : "Photo moved to trash.",
              )
            }
            actions={[
              { id: "like", label: "Like", icon: <Heart />, done: "Liked" },
              { id: "album", label: "Add to album", icon: <Plus />, done: "Added to album" },
              { id: "share", label: "Share with Ryan", icon: <Share2 />, done: "Shared" },
              { id: "download", label: "Download", icon: <Download />, done: "Downloading" },
              { id: "delete", label: "Delete", icon: <Trash2 />, done: "Deleted", tone: "danger" },
            ]}
          />
        </div>
      </div>
      <div className="om-demo-footer">
        <p aria-live="polite">{message}</p>
        <button type="button" onClick={reset}>
          <RotateCcw aria-hidden="true" />
          Reset
        </button>
      </div>
    </div>
  );
}
