const diagram = document.querySelector('.ink-diagram');
const separation = document.querySelector('#ink-separation');

function paintAssembly() {
  const frame = separation.valueAsNumber;
  const description = frame === 0 ? 'Assembled' : frame === 24 ? 'Fully exploded' : 'Partway open';
  diagram.style.setProperty('--frame-x', (frame % 5) * -20 + '%');
  diagram.style.setProperty('--frame-y', Math.floor(frame / 5) * -20 + '%');
  separation.setAttribute('aria-valuetext', description + ', frame ' + (frame + 1) + ' of 25');
}

paintAssembly();
separation.addEventListener('input', paintAssembly);
separation.closest('.ink-range').hidden = false;

const lookbook = document.querySelector('.ink-lookbook');
const choices = lookbook.querySelector('.ink-lookbook__choices');
const looks = [...lookbook.querySelectorAll('[data-look]')];
const buttons = looks.map((look) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-controls', 'ink-look-frames');
  button.append(look.querySelector('.ink-look__label').cloneNode(true));
  choices.append(button);
  return button;
});

function selectLook(current) {
  looks.forEach((look, index) => {
    look.hidden = index !== current;
    buttons[index].setAttribute('aria-pressed', String(index === current));
  });
}

buttons.forEach((button, index) => {
  button.addEventListener('click', () => selectLook(index));
});
selectLook(0);
lookbook.classList.add('is-interactive');
choices.hidden = false;

const demo = document.querySelector('.ink-film video');
demo.addEventListener('play', () => {
  const player = demo.parentElement;
  if (document.activeElement === player.querySelector('.vid__big')) {
    requestAnimationFrame(() => player.querySelector('.vid__play').focus({ preventScroll: true }));
  }
});
