const demo = document.querySelector('.edit-film video');
demo.addEventListener('play', () => {
  const player = demo.parentElement;
  if (document.activeElement === player.querySelector('.vid__big')) {
    requestAnimationFrame(() => player.querySelector('.vid__play').focus({ preventScroll: true }));
  }
});
