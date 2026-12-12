// Input: mouse + keyboard mapped onto the hitboxes the renderer
// registered this frame. Topmost (last registered) wins.

export function attachInput(canvas, game, dispatch) {
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  const hitAt = (x, y) => {
    for (let i = game.ui.hits.length - 1; i >= 0; i--) {
      const hit = game.ui.hits[i];
      if (x >= hit.x && x <= hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h) return hit;
    }
    return null;
  };
  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = toGame(event);
    game.ui.mouse = { x, y };
    const hit = hitAt(x, y);
    game.ui.hoverCard = hit?.action === 'card' ? hit.index : null;
    game.ui.hoverEnemy = hit?.action === 'enemy' ? hit.enemy : null;
    game.ui.hoverReward = hit?.action === 'rewardCard' ? hit.index : null;
    canvas.style.cursor = hit ? 'pointer' : 'default';
  });
  canvas.addEventListener('click', (event) => {
    const { x, y } = toGame(event);
    const hit = hitAt(x, y);
    if (hit) dispatch(hit);
  });
  window.addEventListener('keydown', (event) => {
    if (event.key >= '1' && event.key <= '9') {
      dispatch({ action: 'hotkeyCard', index: Number(event.key) - 1 });
    } else if (event.key === 'e' || event.key === 'E' || event.key === ' ') {
      event.preventDefault();
      dispatch({ action: 'endTurn' });
    } else if (event.key === 'Escape') {
      dispatch({ action: 'cancel' });
    } else if (event.key === 'Enter') {
      dispatch({ action: 'confirm' });
    }
  });
}
