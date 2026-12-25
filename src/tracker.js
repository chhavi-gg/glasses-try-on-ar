// Face tracking with MediaPipe, loaded only when it is needed.
const PACKAGE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

let loading, mode = 'VIDEO';
export function loadTracker() {
  loading ??= (async () => {
    const { FilesetResolver, FaceLandmarker } = await import(`${PACKAGE}/vision_bundle.mjs`);
    const files = await FilesetResolver.forVisionTasks(`${PACKAGE}/wasm`);
    const make = (delegate) => FaceLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: mode, numFaces: 1, outputFacialTransformationMatrixes: true
    });
    return make('GPU').catch(() => make('CPU'));
  })();
  loading.catch(() => { loading = null; }); // a failed download can be tried again
  return loading;
}

// Returns the head position as a 4x4 matrix in centimetres, or null.
export async function findFace(tracker, source, wanted, time) {
  if (mode !== wanted) { mode = wanted; await tracker.setOptions({ runningMode: wanted }); }
  const result = wanted === 'IMAGE' ? tracker.detect(source) : tracker.detectForVideo(source, time);
  return result.facialTransformationMatrixes?.[0]?.data ?? null;
}
