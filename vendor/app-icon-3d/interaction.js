/**
 * @license MIT — Daniel James Tronca / app-icon-3d (interaction)
 */
export function shouldAnimateIcon(autoRotate, reducedMotion) {
  return autoRotate && !reducedMotion;
}

export function updateIconRotation(rotation, delta, autoRotate, reducedMotion, dragging) {
  const damping = Math.pow(0.08, delta);
  const spin = shouldAnimateIcon(autoRotate, reducedMotion) && !dragging ? 0.34 * delta : 0;
  return {
    x: rotation.x + (dragging ? 0 : rotation.velocityX * delta),
    y: rotation.y + spin + (dragging ? 0 : rotation.velocityY * delta),
    velocityX: dragging ? rotation.velocityX : rotation.velocityX * damping,
    velocityY: dragging ? rotation.velocityY : rotation.velocityY * damping,
  };
}