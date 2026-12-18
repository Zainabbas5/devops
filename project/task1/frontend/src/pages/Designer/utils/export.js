import toast from 'react-hot-toast';

/* Exports the Konva stage as a downloadable PNG. */
export function exportStagePNG(stageRef, filename = 'lawn-design') {
  if (!stageRef.current) return;
  const uri = stageRef.current.toDataURL({ pixelRatio: 2 });
  const a = document.createElement('a');
  a.href = uri;
  a.download = `${filename}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  toast.success('Canvas exported as PNG!');
}

/* Small low-res snapshot used as the project's list-view thumbnail. */
export function captureThumbnail(stageRef) {
  if (!stageRef.current) return null;
  return stageRef.current.toDataURL({ pixelRatio: 0.25 });
}
