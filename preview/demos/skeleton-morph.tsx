import { useEffect, useState } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "../../registry/uiora/button/button";
import { MorphBlock, SkeletonMorph } from "../../registry/uiora/skeleton-morph/skeleton-morph";
import "./skeleton-morph.demo.css";

export function ProfileCard() {
  const [loading, setLoading] = useState(true);
  const [following, setFollowing] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setLoading(false), 1800);
    return () => clearTimeout(timer);
  }, [loading]);
  return (
    <div className="loading-profile">
      <SkeletonMorph loading={loading} loadingLabel="Loading profile" className="loading-card">
        <div className="loading-bio">
          <MorphBlock width={52} height={52} radius="circle">
            <img src="/media/people/jasmine-brooks.webp" alt="" />
          </MorphBlock>
          <div>
            <MorphBlock width={124} lines={1}>
              <strong>Jasmine Brooks</strong>
            </MorphBlock>
            <MorphBlock width={164} lines={1}>
              Design lead
            </MorphBlock>
          </div>
        </div>
        <div className="loading-follow">
          <MorphBlock width={90} lines={1}>
            <strong>2.4k</strong> followers
          </MorphBlock>
          <MorphBlock width={90} height={32} radius={13}>
            <Button
              size="sm"
              variant={following ? "secondary" : "primary"}
              aria-pressed={following}
              onClick={() => setFollowing(!following)}
            >
              {following ? "Following" : "Follow"}
            </Button>
          </MorphBlock>
        </div>
      </SkeletonMorph>
      <Button variant="ghost" size="sm" onClick={() => setLoading(true)} aria-disabled={loading}>
        <RotateCw size={15} />
        Reload
      </Button>
    </div>
  );
}
