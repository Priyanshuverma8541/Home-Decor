import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Map as MapLibreMap, NavigationControl, AttributionControl, setWorkerUrl } from "maplibre-gl";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { ArrowDownToLine, ArrowUpFromLine, Crosshair, Layers3, MapPin, Plus, Radar, Search, Shield, Trash2, X } from "lucide-react";
import { intelligenceAPI } from "../../services/api.js";
import "maplibre-gl/dist/maplibre-gl.css";
import "./IntelligenceMap.css";

const mapStyle = "https://tiles.openfreemap.org/styles/liberty";
const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

setWorkerUrl(maplibreWorkerUrl);

function featureCollection(markers) {
  return { type: "FeatureCollection", features: (markers || []).map((marker) => ({ type: "Feature", id: String(marker._id), geometry: { type: "Point", coordinates: [Number(marker.longitude), Number(marker.latitude)] }, properties: { id: String(marker._id), title: marker.title, color: marker.color || "#c77b3f", evidenceType: marker.evidenceType } })) };
}

function coordinateQuery(value) {
  const match = value.trim().match(/^(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) return null;
  const first = Number(match[1]), second = Number(match[2]);
  if (Math.abs(first) <= 90 && Math.abs(second) <= 180) return [second, first];
  return null;
}

export default function IntelligenceMap() {
  const mapContainer = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const addingMarkerRef = useRef(false);
  const geocodeAt = useRef(0);
  const importInput = useRef(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [workspace, setWorkspace] = useState(null);
  const [markers, setMarkers] = useState([]);
  const [selectedMarker, setSelectedMarker] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [addingMarker, setAddingMarker] = useState(false);
  const [pendingPoint, setPendingPoint] = useState(null);
  const [layersOpen, setLayersOpen] = useState(false);
  const [creatingWorkspace, setCreatingWorkspace] = useState(false);
  const [workspaceName, setWorkspaceName] = useState("");
  const [workspaceDescription, setWorkspaceDescription] = useState("");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [draftMarker, setDraftMarker] = useState({ title: "", note: "", evidenceType: "public", source: "" });
  const markerCount = markers.length;

  const loadWorkspace = useCallback(async (id) => {
    if (!id) return;
    setError("");
    try {
      const { data } = await intelligenceAPI.getWorkspace(id);
      setWorkspace(data.workspace);
      setMarkers(data.workspace.markers || []);
      setSelectedMarker(null);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not open this investigation.");
    }
  }, []);

  useEffect(() => {
    let active = true;
    intelligenceAPI.workspaces().then(({ data }) => {
      if (!active) return;
      const rows = data.workspaces || [];
      setWorkspaces(rows);
      if (rows[0]) {
        setWorkspace(rows[0]);
        setMarkers(rows[0].markers || []);
      }
    }).catch((requestError) => active && setError(requestError.response?.data?.message || "Savitri Intelligence could not reach its workspace service."))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return undefined;
    const map = new MapLibreMap({ container: mapContainer.current, style: mapStyle, center: [88.3639, 22.5726], zoom: 10, pitch: 0, attributionControl: false });
    mapRef.current = map;
    map.addControl(new NavigationControl({ visualizePitch: true }), "bottom-right");
    map.addControl(new AttributionControl({ compact: true, customAttribution: '<a href="https://openfreemap.org/" target="_blank" rel="noopener">OpenFreeMap</a>' }), "bottom-right");
    map.on("load", () => {
      map.addSource("investigation-markers", { type: "geojson", data: featureCollection([]) });
      map.addLayer({ id: "investigation-markers-glow", type: "circle", source: "investigation-markers", paint: { "circle-radius": 16, "circle-color": ["get", "color"], "circle-opacity": 0.16, "circle-blur": 0.25 } });
      map.addLayer({ id: "investigation-markers", type: "circle", source: "investigation-markers", paint: { "circle-radius": 8, "circle-color": ["get", "color"], "circle-stroke-color": "#fffaf4", "circle-stroke-width": 2, "circle-opacity": 0.96 } });
      map.addLayer({ id: "investigation-marker-labels", type: "symbol", source: "investigation-markers", layout: { "text-field": ["get", "title"], "text-size": 11, "text-offset": [0, 1.7], "text-anchor": "top", "text-allow-overlap": false }, paint: { "text-color": "#25342f", "text-halo-color": "#fffaf4", "text-halo-width": 1.5 } });
    });
    map.on("click", "investigation-markers", (event) => {
      const id = event.features?.[0]?.properties?.id;
      const marker = markersRef.current.find((item) => String(item._id) === String(id));
      if (marker) { setSelectedMarker(marker); setPendingPoint(null); }
    });
    map.on("mouseenter", "investigation-markers", () => { map.getCanvas().style.cursor = "pointer"; });
    map.on("mouseleave", "investigation-markers", () => { map.getCanvas().style.cursor = addingMarker ? "crosshair" : ""; });
    map.on("click", (event) => {
      if (!addingMarkerRef.current || event.originalEvent.target?.closest?.(".maplibregl-control")) return;
      setPendingPoint({ latitude: Number(event.lngLat.lat.toFixed(6)), longitude: Number(event.lngLat.lng.toFixed(6)) });
      setDraftMarker({ title: "", note: "", evidenceType: "public", source: "" });
      setSelectedMarker(null);
      setAddingMarker(false);
      map.getCanvas().style.cursor = "";
    });
    map.on("error", (event) => { if (event?.error) setMessage("Map provider is reconnecting. Investigation data remains available."); });
    return () => { map.remove(); mapRef.current = null; };
    // Map handlers read the current values through the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    markersRef.current = markers;
    const map = mapRef.current;
    if (!map) return;
    const update = () => {
      const source = map.getSource("investigation-markers");
      if (source) source.setData(featureCollection(markers));
      const visibility = workspace?.layers?.markers === false ? "none" : "visible";
      for (const layer of ["investigation-markers", "investigation-markers-glow", "investigation-marker-labels"]) if (map.getLayer(layer)) map.setLayoutProperty(layer, "visibility", visibility);
    };
    if (map.isStyleLoaded()) update(); else map.once("load", update);
  }, [markers, workspace]);

  useEffect(() => {
    addingMarkerRef.current = addingMarker;
    const map = mapRef.current;
    if (map) map.getCanvas().style.cursor = addingMarker ? "crosshair" : "";
  }, [addingMarker]);

  const activateWorkspace = async (id) => {
    const existing = workspaces.find((item) => String(item._id) === String(id));
    if (!existing) return;
    setWorkspace(existing);
    setMarkers(existing.markers || []);
    setSelectedMarker(null);
    setPendingPoint(null);
    await loadWorkspace(existing._id);
  };

  const createWorkspace = async (event) => {
    event.preventDefault();
    const name = workspaceName.trim();
    if (!name) return;
    setSaving(true); setError("");
    try {
      const { data } = await intelligenceAPI.createWorkspace({ name, description: workspaceDescription.trim() });
      setWorkspaces((rows) => [data.workspace, ...rows]);
      setWorkspace(data.workspace); setMarkers([]); setSelectedMarker(null); setPendingPoint(null);
      setCreatingWorkspace(false); setWorkspaceName(""); setWorkspaceDescription("");
      setMessage("Investigation created and saved to your workspace.");
    } catch (requestError) { setError(requestError.response?.data?.message || "Could not create the investigation."); }
    finally { setSaving(false); }
  };

  const saveMarker = async (event) => {
    event.preventDefault();
    if (!workspace || !pendingPoint || !draftMarker.title.trim()) return;
    setSaving(true); setError("");
    try {
      const { data } = await intelligenceAPI.addMarker(workspace._id, { ...pendingPoint, ...draftMarker, title: draftMarker.title.trim() });
      setMarkers((rows) => [...rows, data.marker]);
      setWorkspaces((rows) => rows.map((item) => String(item._id) === String(workspace._id) ? { ...item, markers: [...(item.markers || []), data.marker] } : item));
      setWorkspace((item) => ({ ...item, markers: [...(item.markers || []), data.marker] }));
      setPendingPoint(null); setSelectedMarker(data.marker); setDraftMarker({ title: "", note: "", evidenceType: "public", source: "" });
      setMessage("Marker saved to this investigation.");
    } catch (requestError) { setError(requestError.response?.data?.message || "Could not save this marker."); }
    finally { setSaving(false); }
  };

  const removeMarker = async (marker) => {
    if (!workspace || !window.confirm(`Remove “${marker.title}” from this investigation?`)) return;
    try {
      await intelligenceAPI.deleteMarker(workspace._id, marker._id);
      const next = markers.filter((item) => String(item._id) !== String(marker._id));
      setMarkers(next); setWorkspace((item) => ({ ...item, markers: next }));
      setWorkspaces((rows) => rows.map((item) => String(item._id) === String(workspace._id) ? { ...item, markers: next } : item));
      setSelectedMarker(null);
    } catch (requestError) { setError(requestError.response?.data?.message || "Could not remove the marker."); }
  };

  const toggleMarkers = async () => {
    if (!workspace) return;
    const next = workspace.layers?.markers === false;
    const update = { ...workspace, layers: { ...(workspace.layers || {}), markers: next } };
    setWorkspace(update);
    setWorkspaces((rows) => rows.map((item) => String(item._id) === String(workspace._id) ? update : item));
    try { await intelligenceAPI.updateWorkspace(workspace._id, { layers: update.layers }); }
    catch (requestError) { setError(requestError.response?.data?.message || "Could not save layer preference."); }
  };

  const searchPlace = async (event) => {
    event.preventDefault();
    const value = query.trim();
    if (!value) return;
    const map = mapRef.current;
    const coordinates = coordinateQuery(value);
    if (coordinates) { map?.flyTo({ center: coordinates, zoom: 13, duration: 900 }); setMessage("Centered on the coordinates you entered."); return; }
    if (value.length < 2) { setError("Enter a place name or latitude, longitude."); return; }
    const remaining = 1000 - (Date.now() - geocodeAt.current);
    if (remaining > 0) await wait(remaining);
    geocodeAt.current = Date.now(); setSearching(true); setError("");
    try {
      const response = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(value)}&limit=5`);
      if (!response.ok) throw new Error("Place search is temporarily unavailable.");
      const result = await response.json();
      const feature = result.features?.[0];
      if (!feature) throw new Error("No matching place was found.");
      const [longitude, latitude] = feature.geometry.coordinates;
      map?.flyTo({ center: [longitude, latitude], zoom: 12, duration: 900 });
      setMessage(`Map centered on ${feature.properties.name || value}.`);
    } catch (requestError) { setError(requestError.message || "Could not search for this place."); }
    finally { setSearching(false); }
  };

  const exportGeoJSON = () => {
    if (!workspace) return;
    const collection = { type: "FeatureCollection", name: workspace.name, features: markers.map((marker) => ({ type: "Feature", id: String(marker._id), geometry: { type: "Point", coordinates: [marker.longitude, marker.latitude] }, properties: { title: marker.title, note: marker.note, evidenceType: marker.evidenceType, source: marker.source, createdAt: marker.createdAt } })) };
    const url = URL.createObjectURL(new Blob([JSON.stringify(collection, null, 2)], { type: "application/geo+json" }));
    const link = document.createElement("a"); link.href = url; link.download = `${workspace.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "investigation"}.geojson`; link.click(); URL.revokeObjectURL(url);
  };

  const importGeoJSON = async (event) => {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file || !workspace) return;
    try {
      const data = JSON.parse(await file.text());
      const features = data.type === "FeatureCollection" && Array.isArray(data.features) ? data.features : data.type === "Feature" ? [data] : [];
      const points = features.filter((feature) => feature?.geometry?.type === "Point" && Array.isArray(feature.geometry.coordinates)).slice(0, Math.max(0, 1000 - markers.length));
      if (!points.length) throw new Error("Choose a GeoJSON file that contains Point features.");
      setSaving(true); setError("");
      const imported = [];
      for (const feature of points) {
        const [longitude, latitude] = feature.geometry.coordinates;
        const title = String(feature.properties?.title || feature.properties?.name || "Imported location").slice(0, 160);
        const { data: response } = await intelligenceAPI.addMarker(workspace._id, { title, note: String(feature.properties?.note || "Imported from GeoJSON.").slice(0, 4000), latitude, longitude, evidenceType: "user-supplied", source: file.name });
        imported.push(response.marker);
      }
      setMarkers((rows) => [...rows, ...imported]); setWorkspace((item) => ({ ...item, markers: [...(item.markers || []), ...imported] }));
      setWorkspaces((rows) => rows.map((item) => String(item._id) === String(workspace._id) ? { ...item, markers: [...(item.markers || []), ...imported] } : item));
      setMessage(`Imported ${imported.length} point${imported.length === 1 ? "" : "s"} from ${file.name}.`);
    } catch (requestError) { setError(requestError.response?.data?.message || requestError.message || "Could not import that GeoJSON file."); }
    finally { setSaving(false); }
  };

  const removeWorkspace = async () => {
    if (!workspace || !window.confirm(`Delete “${workspace.name}” and its ${markers.length} saved marker${markers.length === 1 ? "" : "s"}?`)) return;
    try {
      await intelligenceAPI.deleteWorkspace(workspace._id);
      const next = workspaces.filter((item) => String(item._id) !== String(workspace._id));
      setWorkspaces(next); setWorkspace(next[0] || null); setMarkers(next[0]?.markers || []); setSelectedMarker(null); setPendingPoint(null);
    } catch (requestError) { setError(requestError.response?.data?.message || "Could not delete this investigation."); }
  };

  const markerPosition = useMemo(() => pendingPoint ? `${pendingPoint.latitude.toFixed(5)}, ${pendingPoint.longitude.toFixed(5)}` : "", [pendingPoint]);

  return <main className="intelligence-page">
    <header className="intelligence-heading"><div className="intelligence-brand"><span className="intelligence-mark"><Radar size={20}/></span><div><div className="intelligence-eyebrow">SAVITRI LIVINGS · INTELLIGENCE</div><h1>Savitri Intelligence</h1><p>See the bigger picture. Connect the dots. Discover the intelligence.</p></div></div><div className="intelligence-header-actions"><span className="intelligence-private"><Shield size={14}/> Private investigation workspace</span><button className="intelligence-primary" onClick={() => { setWorkspaceName(""); setWorkspaceDescription(""); setCreatingWorkspace(true); }}><Plus size={16}/> New investigation</button></div></header>
    {(error || message) && <div className={`intelligence-notice ${error ? "is-error" : ""}`} role={error ? "alert" : "status"}>{error || message}<button aria-label="Dismiss notice" onClick={() => { setError(""); setMessage(""); }}><X size={15}/></button></div>}
    <section className="intelligence-workspace-toolbar"><div className="intelligence-workspace-select"><span>INVESTIGATION</span><select aria-label="Select investigation" value={workspace?._id || ""} onChange={(event) => activateWorkspace(event.target.value)} disabled={!workspaces.length}>{workspaces.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</select><small>{workspace ? `${markerCount} saved markers` : "Create an investigation to begin"}</small></div><form className="intelligence-search" onSubmit={searchPlace}><Search size={17}/><input aria-label="Search place or coordinates" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a place or enter lat, long"/><button disabled={searching || !query.trim()}>{searching ? "Searching…" : "Search"}</button></form><div className="intelligence-toolbar-actions"><button className={addingMarker ? "is-active" : ""} disabled={!workspace} onClick={() => { setSelectedMarker(null); setPendingPoint(null); setAddingMarker((value) => !value); }}><MapPin size={15}/>{addingMarker ? "Click map to place" : "Add marker"}</button><button onClick={() => setLayersOpen((value) => !value)}><Layers3 size={15}/>Layers</button><button disabled={!workspace} onClick={() => importInput.current?.click()}><ArrowUpFromLine size={15}/>GeoJSON</button><button disabled={!workspace} onClick={exportGeoJSON}><ArrowDownToLine size={15}/>Export</button><button className="intelligence-delete-workspace" disabled={!workspace} onClick={removeWorkspace} aria-label="Delete investigation"><Trash2 size={14}/></button><input ref={importInput} type="file" accept=".geojson,.json,application/geo+json,application/json" hidden onChange={importGeoJSON}/></div></section>
    <section className="intelligence-map-stage">
      <div ref={mapContainer} className="intelligence-map" aria-label="Interactive investigation map"/>
      {loading && <div className="intelligence-map-loading">Opening your investigation workspace…</div>}
      {!workspace && !loading && <div className="intelligence-empty"><span><Radar size={26}/></span><h2>Start an investigation</h2><p>Create a private workspace to save map markers, source notes and investigation evidence.</p><button className="intelligence-primary" onClick={() => { setWorkspaceName(""); setWorkspaceDescription(""); setCreatingWorkspace(true); }}><Plus size={16}/> Create workspace</button></div>}
      {addingMarker && <div className="intelligence-map-hint"><Crosshair size={15}/> Click the map where you want to place a marker. <button onClick={() => setAddingMarker(false)}>Cancel</button></div>}
      {(pendingPoint || selectedMarker || layersOpen) && <aside className="intelligence-inspector">
        <header><div><span className="intelligence-inspector-kicker">{layersOpen ? "MAP LAYERS" : pendingPoint ? "NEW OBSERVATION" : "SAVED OBSERVATION"}</span><h2>{layersOpen ? "Visible layers" : pendingPoint ? "Add a marker" : selectedMarker?.title}</h2></div><button className="intelligence-icon-button" aria-label="Close panel" onClick={() => { setLayersOpen(false); setPendingPoint(null); setSelectedMarker(null); }}><X size={17}/></button></header>
        {layersOpen ? <div className="intelligence-layer-list"><label><span><i className="intelligence-layer-swatch"/>Investigation markers<small>Saved locations in this workspace</small></span><input type="checkbox" checked={workspace?.layers?.markers !== false} disabled={!workspace} onChange={toggleMarkers}/></label><div className="intelligence-layer-coming"><Layers3 size={16}/><span><b>Public intelligence layers</b><small>Infrastructure, news and environmental datasets are being added in later phases.</small></span><em>Later phase</em></div></div> : pendingPoint ? <form className="intelligence-marker-form" onSubmit={saveMarker}><label>Map position<input readOnly value={markerPosition}/></label><label>Marker title<input autoFocus maxLength={160} value={draftMarker.title} onChange={(event) => setDraftMarker((form) => ({ ...form, title: event.target.value }))} placeholder="Example: public facility" required/></label><label>What do you know?<textarea maxLength={4000} rows={4} value={draftMarker.note} onChange={(event) => setDraftMarker((form) => ({ ...form, note: event.target.value }))} placeholder="Record an observation and its context."/></label><label>Information type<select value={draftMarker.evidenceType} onChange={(event) => setDraftMarker((form) => ({ ...form, evidenceType: event.target.value }))}><option value="public">Publicly available</option><option value="user-supplied">Supplied by me</option><option value="inferred">Analytical inference</option></select></label><label>Source or reference<input maxLength={500} value={draftMarker.source} onChange={(event) => setDraftMarker((form) => ({ ...form, source: event.target.value }))} placeholder="URL, document or field note"/></label><p className="intelligence-evidence-note">Keep sources clear. Inferences are stored as inferences, not verified evidence.</p><button className="intelligence-primary" disabled={saving}>{saving ? "Saving…" : "Save marker"}</button></form> : selectedMarker ? <div className="intelligence-marker-details"><span className={`intelligence-evidence-tag ${selectedMarker.evidenceType}`}>{selectedMarker.evidenceType === "inferred" ? "Analytical inference" : selectedMarker.evidenceType === "user-supplied" ? "Supplied by you" : "Publicly available"}</span><p>{selectedMarker.note || "No notes recorded."}</p><dl><dt>Coordinates</dt><dd>{Number(selectedMarker.latitude).toFixed(5)}, {Number(selectedMarker.longitude).toFixed(5)}</dd>{selectedMarker.source && <><dt>Source</dt><dd>{selectedMarker.source}</dd></>}<dt>Saved</dt><dd>{selectedMarker.createdAt ? new Date(selectedMarker.createdAt).toLocaleString() : "Just now"}</dd></dl><button className="intelligence-danger" onClick={() => removeMarker(selectedMarker)}><Trash2 size={14}/> Remove marker</button></div> : null}
      </aside>}
    </section>
    <footer className="intelligence-map-footer"><div><span className="intelligence-live-dot"/>Workspace saved to Savitri Livings</div><span>Map tiles: OpenFreeMap · © OpenStreetMap contributors</span><span>Sources, supplied facts and inferences are shown separately</span></footer>
    {creatingWorkspace && <div className="intelligence-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCreatingWorkspace(false); }}><form className="intelligence-modal" role="dialog" aria-modal="true" aria-labelledby="new-investigation-title" onSubmit={createWorkspace}><header><div><span>PRIVATE WORKSPACE</span><h2 id="new-investigation-title">New investigation</h2></div><button type="button" className="intelligence-icon-button" aria-label="Close" onClick={() => setCreatingWorkspace(false)}><X size={17}/></button></header><label>Investigation name<input autoFocus required maxLength={120} value={workspaceName} onChange={(event) => setWorkspaceName(event.target.value)} placeholder="Example: Kolkata infrastructure review"/></label><label>Purpose and scope<textarea rows={4} maxLength={2000} value={workspaceDescription} onChange={(event) => setWorkspaceDescription(event.target.value)} placeholder="Record the lawful research purpose and scope."/></label><div className="intelligence-modal-foot"><span>Each investigation is private to your signed-in account.</span><button className="intelligence-primary" disabled={saving}>{saving ? "Creating…" : "Create investigation"}</button></div></form></div>}
  </main>;
}
