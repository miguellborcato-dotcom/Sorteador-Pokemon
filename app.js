// Pokemon Sorteador - Core Application Logic

// DOM Elements
const studentsInput = document.getElementById('students-input');
const statTotal = document.getElementById('stat-total');
const statRemaining = document.getElementById('stat-remaining');
const soundToggle = document.getElementById('sound-toggle');
const removeOnDraw = document.getElementById('remove-on-draw');

const pokeballWrapper = document.getElementById('pokeball-wrapper');
const pokeballBtn = document.getElementById('pokeball-btn');
const flashOverlay = document.getElementById('flash-overlay');
const particleContainer = document.getElementById('particle-container');
const drawnNameContainer = document.getElementById('drawn-name-container');
const drawnName = document.getElementById('drawn-name');

const drawBtn = document.getElementById('draw-btn');
const dialogText = document.getElementById('dialog-text');
const historyList = document.getElementById('history-list');
const historyEmpty = document.getElementById('history-empty');
const statCaptured = document.getElementById('stat-captured');
const clearBtn = document.getElementById('clear-btn');

// App State
const DEFAULT_STUDENTS = [
  "Ana Beatriz",
  "Ana Luiza",
  "Caio",
  "Cláudio",
  "Daniel",
  "Enzo",
  "Gabriel",
  "Gabriela",
  "Giovana",
  "Giovanne",
  "Júlia",
  "Lenny(Letícia)",
  "Lívia",
  "Lucas",
  "Maria Clara",
  "Max",
  "Miguel Luís",
  "Miguel Raboni",
  "Mirella",
  "Ryan",
  "Lucca(Sarah)",
  "Victor Hugo",
  "Vinícius",
  "Vitor Pontes",
  "Yasmin"
];

let capturedList = [];
let isDrawing = false;
let dialogInterval = null;

// Web Audio API Context
let audioCtx = null;

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  // CORREÇÃO F5: Limpa o histórico guardado para o site iniciar do zero ao recarregar
  localStorage.removeItem('captured_students');
  capturedList = [];
  
  // Força a lista a iniciar com todos os alunos originais
  studentsInput.value = DEFAULT_STUDENTS.join('\n');
  
  renderHistory();
  updateStats();
  
  // Event Listeners
  studentsInput.addEventListener('input', updateStats);
  drawBtn.addEventListener('click', handleDraw);
  clearBtn.addEventListener('click', handleClearHistory);
});

// ==========================================================================
// AUDIO SYNTHESIS (Web Audio API)
// ==========================================================================

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playShakeSound() {
  if (!soundToggle.checked) return;
  initAudio();
  
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(180, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(60, audioCtx.currentTime + 0.15);
  
  gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
  
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.start();
  osc.stop(audioCtx.currentTime + 0.16);
}

function playOpenSound() {
  if (!soundToggle.checked) return;
  initAudio();
  
  const now = audioCtx.currentTime;
  
  const osc1 = audioCtx.createOscillator();
  const gain1 = audioCtx.createGain();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(400, now);
  osc1.frequency.exponentialRampToValueAtTime(1200, now + 0.15);
  
  gain1.gain.setValueAtTime(0.15, now);
  gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
  
  osc1.connect(gain1);
  gain1.connect(audioCtx.destination);
  osc1.start();
  osc1.stop(now + 0.16);
  
  const osc2 = audioCtx.createOscillator();
  const gain2 = audioCtx.createGain();
  osc2.type = 'square';
  osc2.frequency.setValueAtTime(200, now + 0.05);
  osc2.frequency.exponentialRampToValueAtTime(900, now + 0.35);
  
  gain2.gain.setValueAtTime(0.08, now + 0.05);
  gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
  
  osc2.connect(gain2);
  gain2.connect(audioCtx.destination);
  osc2.start();
  osc2.stop(now + 0.36);
  
  const bufferSize = audioCtx.sampleRate * 0.4;
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  
  const noiseSource = audioCtx.createBufferSource();
  noiseSource.buffer = buffer;
  
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(5, now);
  filter.frequency.setValueAtTime(3000, now);
  filter.frequency.exponentialRampToValueAtTime(800, now + 0.35);
  
  const noiseGain = audioCtx.createGain();
  noiseGain.gain.setValueAtTime(0.15, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
  
  noiseSource.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(audioCtx.destination);
  
  noiseSource.start();
  noiseSource.stop(now + 0.4);
}

// ==========================================================================
// TYPEWRITER DIALOGUE EFFECT
// ==========================================================================

function typeDialog(text, callback) {
  if (dialogInterval) clearInterval(dialogInterval);
  
  dialogText.textContent = '';
  let index = 0;
  
  dialogInterval = setInterval(() => {
    if (index < text.length) {
      dialogText.textContent += text[index];
      index++;
    } else {
      clearInterval(dialogInterval);
      if (callback) callback();
    }
  }, 25);
}

// ==========================================================================
// PARTICLE SYSTEM
// ==========================================================================

function createExplosion() {
  particleContainer.innerHTML = '';
  const colors = ['#ffcb05', '#3b4cca', '#ffffff', '#ff3c3c', '#00f0ff', '#ffe600'];
  const particleCount = 45;
  
  for (let i = 0; i < particleCount; i++) {
    const particle = document.createElement('div');
    particle.className = 'particle';
    
    const shapeRand = Math.random();
    if (shapeRand < 0.35) {
      particle.style.borderRadius = '50%';
    } else if (shapeRand < 0.7) {
      particle.style.borderRadius = '0';
      particle.style.transform = 'translate(-50%, -50%) rotate(45deg)';
    } else {
      particle.style.borderRadius = '2px 10px 2px 10px';
      particle.style.transform = 'translate(-50%, -50%) rotate(' + (Math.random() * 360) + 'deg)';
    }
    
    const size = Math.floor(Math.random() * 12) + 6;
    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;
    
    particle.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    particle.style.boxShadow = `0 0 ${size / 2}px ${particle.style.backgroundColor}`;
    
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.floor(Math.random() * 180) + 100;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance;
    
    particle.style.setProperty('--dx', `${dx}px`);
    particle.style.setProperty('--dy', `${dy}px`);
    
    const duration = 0.5 + Math.random() * 0.5;
    particle.style.animationDuration = `${duration}s`;
    
    particleContainer.appendChild(particle);
  }
}

// ==========================================================================
// GAMEPLAY LOGIC & STATS
// ==========================================================================

function getStudentsList() {
  const text = studentsInput.value;
  return text.split('\n')
    .map(name => name.trim())
    .filter(name => name.length > 0);
}

function updateStats() {
  const currentList = getStudentsList();
  
  // CORREÇÃO MATEMÁTICA: O Total fica fixado em 25 e o Restantes lê rigorosamente a lista atual
  statTotal.textContent = 25;
  statRemaining.textContent = currentList.length;
}

// ==========================================================================
// SORTING PROCESS
// ==========================================================================

function handleDraw() {
  if (isDrawing) return;
  initAudio();
  
  const students = getStudentsList();
  
  if (students.length === 0) {
    typeDialog("Ei! Você precisa liberar os alunos no botão de Reset primeiro! 💢");
    if (soundToggle.checked) {
      const errOsc = audioCtx.createOscillator();
      const errGain = audioCtx.createGain();
      errOsc.type = 'sawtooth';
      errOsc.frequency.setValueAtTime(120, audioCtx.currentTime);
      errGain.gain.setValueAtTime(0.1, audioCtx.currentTime);
      errGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
      errOsc.connect(errGain);
      errGain.connect(audioCtx.destination);
      errOsc.start();
      errOsc.stop(audioCtx.currentTime + 0.3);
    }
    return;
  }
  
  isDrawing = true;
  drawBtn.disabled = true;
  clearBtn.disabled = true;
  studentsInput.disabled = true;
  
  pokeballWrapper.className = 'pokeball-wrapper';
  drawnNameContainer.className = 'drawn-name-container';
  
  typeDialog("Professor arremessou a Pokebola... 🎯");
  
  setTimeout(() => {
    pokeballWrapper.classList.add('shaking');
    playShakeSound();
    
    const shake1 = setTimeout(playShakeSound, 500);
    const shake2 = setTimeout(playShakeSound, 1000);
    
    setTimeout(() => {
      pokeballWrapper.classList.remove('shaking');
      
      const randomIndex = Math.floor(Math.random() * students.length);
      const chosenStudent = students[randomIndex];
      
      if (removeOnDraw.checked) {
        students.splice(randomIndex, 1);
        studentsInput.value = students.join('\n');
      }
      
      pokeballWrapper.classList.add('opened');
      
      flashOverlay.classList.add('active');
      flashOverlay.addEventListener('animationend', () => {
        flashOverlay.classList.remove('active');
      }, { once: true });
      
      createExplosion();
      playOpenSound();
      
      drawnName.textContent = chosenStudent;
      drawnNameContainer.classList.add('show');
      
      typeDialog(`Um selvagem ${chosenStudent.toUpperCase()} apareceu! Vá para a lousa! 🌟`, () => {
        isDrawing = false;
        drawBtn.disabled = false;
        clearBtn.disabled = false;
        studentsInput.disabled = false;
        updateStats(); // Sincroniza a contagem imediatamente após a animação de texto
      });
      
      addToHistory(chosenStudent);
      
    }, 1500);
  }, 100);
}

// ==========================================================================
// HISTORY & BOX STORAGE LOGIC
// ==========================================================================

function addToHistory(student) {
  capturedList.unshift(student);
  renderHistory();
}

function renderHistory() {
  historyList.innerHTML = '';
  
  if (capturedList.length === 0) {
    historyEmpty.style.display = 'block';
  } else {
    historyEmpty.style.display = 'none';
    
    capturedList.forEach(student => {
      const li = document.createElement('li');
      li.className = 'history-item';
      li.textContent = student;
      historyList.appendChild(li);
    });
  }
  
  statCaptured.textContent = capturedList.length;
}

function handleClearHistory() {
  initAudio();
  
  const confirmRelease = confirm("Tem certeza de que deseja liberar os alunos do Box e restaurar a lista original do 3ºY na Pokédex?");
  if (confirmRelease) {
    capturedList = [];
    renderHistory();
    
    studentsInput.value = DEFAULT_STUDENTS.join('\n');
    updateStats();
    
    pokeballWrapper.className = 'pokeball-wrapper';
    drawnNameContainer.className = 'drawn-name-container';
    
    typeDialog("Alunos liberados! Lista do 3ºY restaurada na Pokédex! 🕊️");
    
    if (soundToggle.checked) {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(100, now + 0.4);
      
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(now + 0.4);
    }
  }
}