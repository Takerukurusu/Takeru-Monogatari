import type {SceneDestination} from './map-logic'

// Original, screen-readable pixel silhouettes; decorative only. Routing stays on the existing button.
export const LANDMARK_ICON:Record<SceneDestination['id'],string>={
 residential:'M7 1h2v2h2v2h2v2h2v2h-2v6H9v-4H7v4H3V9H1V7h2V5h2V3h2z',
 airport:'M7 1h2v5l5 3v2L9 9v4l3 2v1l-4-1-4 1v-1l3-2V9l-5 2V9l5-3z',
 station:'M4 1h8v1h2v10h-2v1H4v-1H2V2h2z M4 3v5h8V3z M4 9v2h2V9z M10 9v2h2V9z M4 13h2l-2 3H2z M10 13h2l2 3h-2z',
 convenience:'M2 1h12v2H2z M1 4h3v3H1z M5 4h3v3H5z M9 4h3v3H9z M13 4h2v3h-2z M2 8h12v8h-2v-5H8v5H2z M4 10v3h2v-3z',
 omotesando:'M6 1h4v2h2v2h2v7h-2v2h-2v2H6v-2H4v-2H2V5h2V3h2z M7 4v8h2V4z'
}
export function MapLandmarkIcon({id}:{id:SceneDestination['id']}){
 return <svg className="sceneMapLandmarkIcon" viewBox="0 0 16 16" shapeRendering="crispEdges" fill="currentColor" aria-hidden="true" focusable="false"><path d={LANDMARK_ICON[id]} fillRule="evenodd"/></svg>
}
