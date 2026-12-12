import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import UserHomeHeader from "../../home/ui/UserHomeHeader";
import HomeFooterSection from "../../home/ui/HomeFooterSection";
import { communityApi, type CommunityFriendProfile } from "../api/communityApi";
import { apiErrorMessage } from "../../../shared/api/apiError";
import "./friendProfile.css";

export default function FriendProfilePage() {
  const { id } = useParams();
  const [profile, setProfile] = useState<CommunityFriendProfile>();
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState("");
  const load = async () => { try { setProfile(await communityApi.friendProfile(Number(id))); } catch { setError("This customer profile is unavailable."); } };
  useEffect(() => { void load(); }, [id]);
  const connect = async () => { if (!profile || working) return; setWorking(true); setNotice(""); try { if (profile.canAccept && profile.conversationId) await communityApi.acceptConversation(profile.conversationId); else await communityApi.startDirect(profile.id); await load(); } catch (connectError) { setNotice(apiErrorMessage(connectError, "This request could not be sent.")); } finally { setWorking(false); } };
  const toggleBlock = async () => {
    if (!profile || working) return;
    const blocking = !profile.isBlockedByMe;
    if (blocking && !window.confirm(`Block ${profile.displayName}? Neither of you will be able to message the other until you unblock.`)) return;
    setWorking(true); setNotice("");
    try {
      if (blocking) await communityApi.blockUser(profile.id, "Blocked from profile"); else await communityApi.unblockUser(profile.id);
      setNotice(blocking ? `${profile.displayName} is blocked.` : `${profile.displayName} is unblocked.`);
      await load();
    } catch (blockError) { setNotice(apiErrorMessage(blockError, "This change could not be saved.")); }
    finally { setWorking(false); }
  };
  const report = async () => {
    if (!profile || working || !window.confirm(`Report ${profile.displayName} to the ChaoDesi moderation team?`)) return;
    setWorking(true); setNotice("");
    try { await communityApi.report({ targetType: "USER", targetId: profile.id, reasonCode: "USER_REPORTED" }); setNotice("Thanks. Our moderation team will review this profile."); }
    catch (reportError) { setNotice(apiErrorMessage(reportError, "This report could not be sent.")); }
    finally { setWorking(false); }
  };
  return <><UserHomeHeader hideAddAction /><main className="friend-profile-page">
    <Link className="friend-back" to="/community/friends"><span className="material-icons">arrow_back</span> My Friends</Link>
    {error ? <div className="friend-profile-error">{error}</div> : !profile ? <div className="friend-profile-loading">Loading profile…</div> : <>
      <section className="friend-cover"><div className="friend-cover-pattern"/><div className="friend-avatar">{profile.profileImageUrl ? <img src={profile.profileImageUrl} alt=""/> : <span>{profile.displayName.charAt(0).toUpperCase()}</span>}</div></section>
      <section className="friend-profile-main"><div className="friend-identity"><h1>{profile.displayName}{profile.isVerified && <span className="material-icons" title="Verified">verified_user</span>}</h1><p><span className="material-icons">public</span> ChaoDesi community member</p><small>Member since {new Date(profile.createdAtUtc).toLocaleDateString(undefined,{month:"long",year:"numeric"})}</small></div>
        <div className="friend-actions">
          {profile.isBlockedByMe ? <span className="friend-pending"><span className="material-icons">block</span> Blocked</span> : profile.connectionStatus === "ACTIVE" ? <><span className="friend-connected"><span className="material-icons">people</span> Friends</span><Link to={profile.conversationId ? `/community/messages?conversation=${profile.conversationId}` : "/community/messages"}><span className="material-icons">chat</span> Message</Link></> : profile.connectionStatus === "REQUESTED" ? profile.canAccept ? <button onClick={() => void connect()} disabled={working}><span className="material-icons">person_add</span> Accept request</button> : <span className="friend-pending"><span className="material-icons">schedule</span> Request sent</span> : <button onClick={() => void connect()} disabled={working}><span className="material-icons">person_add</span>{profile.directMessagePrivacy === "PUBLIC" ? " Add friend" : " Send request"}</button>}
          <button type="button" className="friend-secondary-action" onClick={() => void toggleBlock()} disabled={working}><span className="material-icons">{profile.isBlockedByMe ? "lock_open" : "block"}</span>{profile.isBlockedByMe ? " Unblock" : " Block"}</button>
          <button type="button" className="friend-secondary-action" onClick={() => void report()} disabled={working}><span className="material-icons">flag</span> Report</button>
        </div>
        {notice ? <p className="friend-profile-notice" role="status">{notice}</p> : null}
      </section>
      <div className="friend-profile-grid"><section><h2>About</h2><div className="friend-about-row"><span className="material-icons">fingerprint</span><div><strong>Community ID</strong><small>{profile.publicId}</small></div></div><div className="friend-about-row"><span className="material-icons">shield</span><div><strong>Privacy protected</strong><small>Email and mobile number are hidden.</small></div></div></section>
        <section><h2>Mutual communities <b>{profile.mutualGroups.length}</b></h2>{profile.mutualGroups.length ? <div className="mutual-groups">{profile.mutualGroups.map(group => <Link key={group.id} to={`/community/groups/${group.slug}`}><span className="material-icons">groups</span><strong>{group.name}</strong><small>View community</small></Link>)}</div> : <p className="friend-no-mutual">You do not share any communities yet.</p>}</section>
      </div>
    </>}
  </main><HomeFooterSection /></>;
}
