import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import HomeFooterSection from "../../home/ui/HomeFooterSection";
import UserHomeHeader from "../../home/ui/UserHomeHeader";
import { useHomeSelectedLocation } from "../../home/hooks/useHomeSelectedLocation";
import { getLocationCities, getLocationCountries, getLocationStates, type CityOption, type CountryOption, type StateOption } from "../../../shared/api/locationMastersApi";
import { communityApi, discoverCommunityWithFallback, enterCommunity, getCommunityFeatureFlags, type CommunityConversation, type CommunityEvent, type CommunityGroup, type CommunityPost } from "../api/communityApi";
import SearchableSelect from "../../../shared/components/SearchableSelect";
import "./communityHome.css";
import "../../home/styles/home.css";
import "./communityHomeMobile.css";

const panels = [
  { icon: "forum", title: "Community Feed", text: "Posts from groups you join and communities recommended for you.", action: "Open feed", href: "/community/feed", feature: "Groups" },
  { icon: "groups", title: "Recommended Groups", text: "Suggestions will adapt to your location, interests and activity.", action: "Discover communities", href: "/community/discover", feature: "Recommendations" },
  { icon: "event", title: "Upcoming Events", text: "Nearby events and events from your groups will appear here.", action: "Browse events", href: "/community/events", feature: "Events" },
  { icon: "mail", title: "Invitations", text: "You have no pending personal invitations.", action: "Create an invitation", href: "/community/invitations/new", feature: "Invitations" },
  { icon: "chat", title: "Messages", text: "Unread direct and group conversations will appear here.", action: "Open messages", href: "/community/messages", feature: "DirectChat" },
  { icon: "explore", title: "Trending Near You", text: "Popular groups, posts and events in your selected area.", action: "See what’s trending", href: "/community/discover", feature: "Recommendations" },
];

const panelId = (title: string) => title.toLowerCase().replace(/\s+/g, "-");
type CommunityHomeCache = { flags:Record<string,boolean>;groups:CommunityGroup[];events:CommunityEvent[];posts:CommunityPost[];conversations:CommunityConversation[];invitations:Record<string,unknown>[];notifications:Record<string,unknown>[];isShowingAllCities:boolean };
let communityHomeCache: CommunityHomeCache | undefined;

export default function CommunityHomePage() {
  const { activeCity, activeLocation, activeLocationLabel, currentCity, currentLocation, setHomeSelectedLocation } = useHomeSelectedLocation();
  const [showLocation, setShowLocation] = useState(false);
  const [isReady, setIsReady] = useState(Boolean(communityHomeCache));
  const [flags, setFlags] = useState<Record<string, boolean>>(communityHomeCache?.flags||{});
  const [groups, setGroups] = useState<CommunityGroup[]>(communityHomeCache?.groups||[]);
  const [events, setEvents] = useState<CommunityEvent[]>(communityHomeCache?.events||[]);
  const [posts, setPosts] = useState<CommunityPost[]>(communityHomeCache?.posts||[]);
  const [conversations, setConversations] = useState<CommunityConversation[]>(communityHomeCache?.conversations||[]);
  const [invitations, setInvitations] = useState<Record<string, unknown>[]>(communityHomeCache?.invitations||[]);
  const [notifications, setNotifications] = useState<Record<string, unknown>[]>(communityHomeCache?.notifications||[]);
  const [loadError, setLoadError] = useState("");
  // Set when the feature flags could not be read (e.g. rate limited or offline): that is not the same as "disabled".
  const [flagsFailed, setFlagsFailed] = useState(false);
  const [flagsAttempt, setFlagsAttempt] = useState(0);
  const [isShowingAllCities, setIsShowingAllCities] = useState(communityHomeCache?.isShowingAllCities||false);
  const visiblePanels = panels.filter(panel => flags[panel.feature] === true);

  useEffect(() => {
    let active = true;
    void enterCommunity().catch(()=>undefined);
    getCommunityFeatureFlags().then(result => { if (active) { setFlags(result); setFlagsFailed(false); setIsReady(true); } }).catch(() => { if (active) { setFlagsFailed(true); setIsReady(true); } });
    return () => { active = false; };
  }, [flagsAttempt]);

  useEffect(() => {
    if (!isReady) return;
    let active = true;
    void (async()=>{try {
        const discoveryTask=discoverCommunityWithFallback({city:activeLocation.cityName||undefined,state:activeLocation.stateName||undefined,country:activeLocation.countryName||undefined});
        const auxiliaryTask=Promise.allSettled([communityApi.groups({ page: 1, pageSize: 100 }),communityApi.conversations(),communityApi.invitations(),communityApi.notifications()]);
        const result=await discoveryTask;
        if (!active) return;
        setGroups(result.groups);setEvents(result.events);setIsShowingAllCities(result.isShowingAllCities);setLoadError("");
        const [allGroupsResult, conversationsResult, invitationsResult, notificationsResult] = await auxiliaryTask;
        const allGroups = allGroupsResult.status === "fulfilled" ? allGroupsResult.value.items : [];
        const mergedGroups = [...result.groups, ...allGroups].filter((group, index, list) => list.findIndex(item => item.id === group.id) === index);
        if (!active) return;
        setGroups(mergedGroups);
        setConversations(conversationsResult.status === "fulfilled" ? conversationsResult.value.items : []);
        setInvitations(invitationsResult.status === "fulfilled" ? invitationsResult.value.items : []);
        const loadedNotifications = notificationsResult.status === "fulfilled" ? notificationsResult.value.items : [];
        const finalNotifications=loadedNotifications.length ? loadedNotifications : demoNotifications;
        setNotifications(finalNotifications);
        // Private groups only show posts to members; asking for them otherwise just returns 404.
        const readableGroups = mergedGroups.filter(group => group.visibility !== "PRIVATE" || Boolean(group.currentUserRole));
        const postResults = await Promise.allSettled(readableGroups.slice(0, 4).map(group => communityApi.posts(group.id)));
        const allPosts = postResults.flatMap(item => item.status === "fulfilled" ? item.value.items : [])
          .filter((post, index, list) => list.findIndex(item => item.id === post.id) === index)
          .sort((a, b) => new Date(b.createdAtUtc).getTime() - new Date(a.createdAtUtc).getTime());
        if (!active) return;
        setPosts(allPosts);
        communityHomeCache={flags,groups:mergedGroups,events:result.events,posts:allPosts,conversations:conversationsResult.status==="fulfilled"?conversationsResult.value.items:[],invitations:invitationsResult.status==="fulfilled"?invitationsResult.value.items:[],notifications:finalNotifications,isShowingAllCities:result.isShowingAllCities};
      } catch { if(active)setLoadError("Community previews could not be loaded. Please try again."); }})();
    return () => { active = false; };
  }, [activeCity, activeLocation.countryName, activeLocation.stateName, isReady, flagsAttempt]);

  return <>
    <UserHomeHeader hideAddAction />
    <main className="community-home chao-home-page">
      <section className="community-hero">
        <div>
          <span className="community-eyebrow">ChaoDesi Groups &amp; Communities</span>
          <h1>Connect with your community</h1>
          <p>Find people, conversations and celebrations that feel close to home.</p>
          <div className="community-hero-stats"><span><b>{groups.length}</b> communities</span><span><b>{posts.length}</b> updates</span><span><b>{events.length}</b> events</span></div>
          {flags.Groups === true ? <Link className="community-create-group-link" to="/community/groups"><span className="material-icons">group_add</span>Create or manage groups</Link> : null}
        </div>
        <div className="community-location">
          <label htmlFor="community-city">Your community location</label>
          <div>
            <span className="material-icons" aria-hidden="true">location_on</span>
            <input id="community-city" value={activeLocationLabel} readOnly aria-label="Location selected at the top of the page" />
            <button type="button" onClick={()=>setShowLocation(true)}>Change</button>
          </div>
          <button type="button" className="community-near-me" onClick={() => setHomeSelectedLocation({cityName:currentCity,stateName:currentLocation.state||"",countryName:currentLocation.country||""})} disabled={!currentCity}>
            <span className="material-icons" aria-hidden="true">my_location</span> Near me
          </button>
          <small>{activeLocationLabel ? `Using top location: ${activeLocationLabel}` : "Choose country, state and city from the top location selector."}</small>
        </div>
      </section>
      {showLocation?<CommunityLocationModal initial={activeLocation} detected={{countryName:currentLocation.country||"",stateName:currentLocation.state||"",cityName:currentCity}} close={()=>setShowLocation(false)} apply={location=>{setHomeSelectedLocation(location);setShowLocation(false)}}/>:null}

      <nav className="community-quick-nav" aria-label="Community sections">
        {visiblePanels.map((panel) => (
          <Link key={panel.title} to={panel.href}>
            <span className="material-icons" aria-hidden="true">{panel.icon}</span>
            <span className="community-quick-nav-label">{panel.title}</span>
          </Link>
        ))}
      </nav>

      {loadError ? <p className="community-home-error">{loadError}</p> : null}
      {isShowingAllCities ? <p className="community-home-notice"><span className="material-icons" aria-hidden="true">travel_explore</span>No communities were found near {activeCity}. Showing popular communities from all locations.</p> : null}
      <section className={`community-grid${isReady ? " is-ready" : ""}`} aria-live="polite">
        {visiblePanels.map((panel, index) => <article id={panelId(panel.title)} className={`community-panel community-panel-${index + 1}`} key={panel.title}>
          <header><span className="material-icons">{panel.icon}</span><div><h2>{panel.title}</h2>{index === 1 && activeCity ? <small>Near {activeCity}</small> : null}</div></header>
          <PanelPreview title={panel.title} text={panel.text} icon={panel.icon} groups={groups} events={events} posts={posts} conversations={conversations} invitations={invitations} notifications={notifications} />
          <Link to={panel.href}>{panel.action}<span aria-hidden="true">→</span></Link>
        </article>)}
        {isReady && flagsFailed && visiblePanels.length === 0 ? <article className="community-panel"><div className="community-empty"><span className="material-icons">cloud_off</span><h2>Couldn't load Groups &amp; Communities</h2><p>Check your connection and try again in a moment.</p><button type="button" className="community-retry" onClick={() => setFlagsAttempt(value => value + 1)}>Try again</button></div></article> : null}
        {isReady && !flagsFailed && visiblePanels.length === 0 ? <article className="community-panel"><div className="community-empty"><span className="material-icons">toggle_off</span><h2>Community features are currently disabled</h2><p>A Super Admin can enable individual capabilities when they are ready.</p></div></article> : null}
      </section>
    </main>
    <HomeFooterSection />
  </>;
}

function CommunityLocationModal({initial,detected,close,apply}:{initial:{countryName?:string;stateName?:string;cityName?:string};detected:{countryName:string;stateName:string;cityName:string};close:()=>void;apply:(location:{countryName:string;stateName:string;cityName:string})=>void}){
  const [countries,setCountries]=useState<CountryOption[]>([]),[states,setStates]=useState<StateOption[]>([]),[cities,setCities]=useState<CityOption[]>([]);
  const [country,setCountry]=useState<CountryOption>(),[state,setState]=useState<StateOption>(),[city,setCity]=useState<CityOption>();
  const [loadingCountries,setLoadingCountries]=useState(true),[loadingStates,setLoadingStates]=useState(false),[loadingCities,setLoadingCities]=useState(false);
  const stateRequest=useRef(0),cityRequest=useRef(0);
  useEffect(()=>{let active=true;void(async()=>{try{const countryRows=await getLocationCountries();if(!active)return;setCountries(countryRows);const selectedCountry=countryRows.find(item=>item.name.localeCompare(initial.countryName||"",undefined,{sensitivity:"accent"})===0);if(!selectedCountry)return;setCountry(selectedCountry);setLoadingStates(true);const stateRows=await getLocationStates(selectedCountry.id);if(!active)return;setStates(stateRows);const selectedState=stateRows.find(item=>item.name.localeCompare(initial.stateName||"",undefined,{sensitivity:"accent"})===0||item.code.localeCompare(initial.stateName||"",undefined,{sensitivity:"accent"})===0);if(!selectedState)return;setState(selectedState);setLoadingCities(true);const cityRows=await getLocationCities(selectedState.id);if(!active)return;setCities(cityRows);setCity(cityRows.find(item=>item.name.localeCompare(initial.cityName||"",undefined,{sensitivity:"accent"})===0))}finally{if(active){setLoadingCountries(false);setLoadingStates(false);setLoadingCities(false)}}})();return()=>{active=false}},[initial.cityName,initial.countryName,initial.stateName]);
  async function changeCountry(id:number){const request=++stateRequest.current;++cityRequest.current;const next=countries.find(item=>item.id===id);setCountry(next);setState(undefined);setCity(undefined);setStates([]);setCities([]);setLoadingCities(false);if(!next)return;setLoadingStates(true);try{const result=await getLocationStates(next.id);if(request===stateRequest.current)setStates(result)}finally{if(request===stateRequest.current)setLoadingStates(false)}}
  async function changeState(id:number){const request=++cityRequest.current;const next=states.find(item=>item.id===id);setState(next);setCity(undefined);setCities([]);if(!next)return;setLoadingCities(true);try{const result=await getLocationCities(next.id);if(request===cityRequest.current)setCities(result)}finally{if(request===cityRequest.current)setLoadingCities(false)}}
  return <div className="home-location-modal-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)close()}}><div className="home-location-modal" role="dialog" aria-modal="true" aria-labelledby="community-location-title"><button type="button" className="home-location-modal-close" onClick={close} aria-label="Close location popup"><i className="material-icons">close</i></button><div className="home-location-modal-head"><i className="material-icons">location_on</i><div><h3 id="community-location-title">Location</h3><p>{[initial.cityName,initial.stateName,initial.countryName].filter(Boolean).join(", ")||"Choose your location"}</p></div></div><div className="home-location-select-grid"><label>Country<select value={country?.id||""} disabled={loadingCountries} autoFocus onChange={event=>void changeCountry(Number(event.target.value))}><option value="">{loadingCountries?"Loading countries":"Select Country"}</option>{countries.map(item=><option value={item.id} key={item.id}>{item.name}</option>)}</select></label><label>State<SearchableSelect value={state?String(state.id):""} options={states.map(item=>({value:String(item.id),label:item.name}))} disabled={!country||loadingStates} onChange={value=>void changeState(Number(value))} placeholder={loadingStates?"Loading states":"Select State"} searchPlaceholder="Search state" emptyText="No state matches"/></label><label>City<SearchableSelect value={city?String(city.id):""} options={cities.map(item=>({value:String(item.id),label:item.name}))} disabled={!state||loadingCities} onChange={value=>setCity(cities.find(item=>item.id===Number(value)))} placeholder={loadingCities?"Loading cities":"Select City"} searchPlaceholder="Search city" emptyText="No city matches"/></label></div>{loadingCountries||loadingStates||loadingCities?<div className="home-location-loading"><span className="home-location-spinner"></span>{loadingCountries?"Loading countries":loadingStates?"Loading states":"Loading cities"}</div>:null}<div className="home-location-modal-actions"><button type="button" className="home-location-secondary" onClick={()=>apply(detected)} disabled={!detected.cityName}><i className="material-icons">my_location</i>Use current</button><button type="button" className="home-location-primary" disabled={!country||!state||!city} onClick={()=>country&&state&&city&&apply({countryName:country.name,stateName:state.name,cityName:city.name})}><i className="material-icons">refresh</i>Reload</button></div></div></div>}

function PanelPreview({ title, text, icon, groups, events, posts, conversations, invitations, notifications }: { title: string; text: string; icon: string; groups: CommunityGroup[]; events: CommunityEvent[]; posts: CommunityPost[]; conversations: CommunityConversation[]; invitations: Record<string, unknown>[]; notifications: Record<string, unknown>[] }) {
  if (title === "Community Feed" && posts.length) {
    return <div className="community-preview-list community-preview-feed">{posts.slice(0, 4).map(post => <Link key={post.id} to="/community/feed"><strong>{post.authorName}</strong><span>{post.title || post.body}</span><small>{post.reactionCount} reactions · {post.commentCount} comments</small></Link>)}</div>;
  }
  if (title === "Recommended Groups" || title === "Trending Near You") {
    const preview = groups.slice(0, title === "Trending Near You" ? 2 : 3);
    if (preview.length) return <div className="community-preview-list">{preview.map(group => <Link key={group.id} to={`/community/groups/${group.slug || toGroupSlug(group.name)}`}><strong>{group.name}</strong><small>{group.memberCount} members{group.city ? ` · ${group.city}` : ""}</small></Link>)}</div>;
  }
  if (title === "Upcoming Events" && events.length) {
    return <div className="community-preview-list">{events.slice(0, 3).map(event => <Link key={event.id} to="/community/events"><strong>{event.title}</strong><small>{new Date(event.startAtUtc).toLocaleDateString()} · {event.city || event.venueName || "Online"}</small></Link>)}</div>;
  }
  if (title === "Invitations" && invitations.length) {
    return <div className="community-preview-list">{invitations.slice(0, 3).map((item, index) => <Link key={String(item.id ?? index)} to={`/community/invitations/manage/${String(item.id)}`}><strong>{String(item.title || "Community invitation")}</strong><small>{String(item.invitationType || "CUSTOM").replace(/_/g, " ")} · {String(item.status || "DRAFT")}</small></Link>)}</div>;
  }
  if (title === "Messages" && conversations.length) {
    return <div className="community-preview-list">{conversations.slice(0, 3).map(item => <Link key={item.id} to="/community/messages"><strong>{item.title || "Community member"}</strong><span>{item.status === "REQUESTED" ? "New message request" : "Continue your conversation"}</span><small>{item.unreadCount} unread message{item.unreadCount === 1 ? "" : "s"}</small></Link>)}</div>;
  }
  if (title === "Trending Near You" && notifications.length) {
    return <div className="community-preview-list">{notifications.slice(0, 2).map((item, index) => <Link key={String(item.id ?? index)} to="/community/notifications"><strong>{String(item.title || item.notificationType || "Community update")}</strong><span>{String(item.body || "See what is happening in your community.")}</span></Link>)}</div>;
  }
  return <div className="community-empty"><span className="material-icons">{icon}</span><p>{text}</p></div>;
}

function toGroupSlug(name: string) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const demoNotifications: Record<string, unknown>[] = [
  { id: "welcome", title: "Welcome to ChaoDesi Community", body: "Explore local groups, introduce yourself and connect with neighbors." },
  { id: "event", title: "Community events this week", body: "Three local celebrations are accepting RSVPs now." },
  { id: "conversation", title: "Keep the conversation going", body: "Visit Messages to connect directly with community members." }
];
