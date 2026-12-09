/**
 * Makes the formula book (docs/formulas.md) in content/formulas/physics.json: physical constants
 * (CODATA 2022, IAU) and the equations of physics, with a few of geometry, named in English,
 * French and Spanish. Facts only: values from the CODATA tables, equations as every textbook
 * writes them.
 *
 *   npm run formulas:build
 *
 * A constant's term is "symbol = value unit"; an equation's, its LaTeX. Each equation's note lists
 * its symbols, shown with the question: the answer is written with them. The server imports the
 * book at start, shared with every account, whenever it changes.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FORMULA_LANG, bookEquation, symbolsOf, type Formula } from "../shared/vocab/formula.ts";
import { parseVocabFile, type VocabFile, type VocabFileEntry } from "../shared/vocab/format.ts";

export const FORMULAS_DIR = resolve(fileURLToPath(new URL("..", import.meta.url)), "content", "formulas");

const r = String.raw;

/** A name in the three languages. */
type Names = [en: string, fr: string, es: string];

/** symbol (LaTeX), value as CODATA writes it ("6.67430e-11"), unit (inside \mathrm{}), names. */
type Constant = [symbol: string, value: string, unit: string, ...names: Names];
type Eq = [tex: string, ...names: Names];

interface Section<T> {
  title: Names;
  items: T[];
}

export const CONSTANTS: Section<Constant>[] = [
  {
    title: ["Universal constants", "Constantes universelles", "Constantes universales"],
    items: [
      ["c", "299792458", r`m\,s^{-1}`, "Speed of light in vacuum", "Vitesse de la lumière dans le vide", "Velocidad de la luz en el vacío"],
      ["G", "6.67430e-11", r`m^3\,kg^{-1}\,s^{-2}`, "Gravitational constant", "Constante gravitationnelle", "Constante de gravitación universal"],
      ["h", "6.62607015e-34", r`J\,s`, "Planck constant", "Constante de Planck", "Constante de Planck"],
      [r`\hbar`, "1.054571817e-34", r`J\,s`, "Reduced Planck constant", "Constante de Planck réduite", "Constante de Planck reducida"],
      ["e", "1.602176634e-19", "C", "Elementary charge", "Charge élémentaire", "Carga elemental"],
      ["k_B", "1.380649e-23", r`J\,K^{-1}`, "Boltzmann constant", "Constante de Boltzmann", "Constante de Boltzmann"],
      ["N_A", "6.02214076e23", r`mol^{-1}`, "Avogadro constant", "Constante d'Avogadro", "Constante de Avogadro"],
      [r`\varepsilon_0`, "8.8541878188e-12", r`F\,m^{-1}`, "Vacuum permittivity", "Permittivité du vide", "Permitividad del vacío"],
      [r`\mu_0`, "1.25663706127e-6", r`N\,A^{-2}`, "Vacuum permeability", "Perméabilité du vide", "Permeabilidad del vacío"],
      ["Z_0", "376.730313412", r`\Omega`, "Impedance of free space", "Impédance du vide", "Impedancia del vacío"],
      [r`\alpha`, "7.2973525643e-3", "", "Fine-structure constant", "Constante de structure fine", "Constante de estructura fina"],
      [r`\alpha^{-1}`, "137.035999177", "", "Inverse fine-structure constant", "Inverse de la constante de structure fine", "Inverso de la constante de estructura fina"],
    ],
  },
  {
    title: ["Atoms and particles", "Atomes et particules", "Átomos y partículas"],
    items: [
      ["m_e", "9.1093837139e-31", "kg", "Electron mass", "Masse de l'électron", "Masa del electrón"],
      ["m_p", "1.67262192595e-27", "kg", "Proton mass", "Masse du proton", "Masa del protón"],
      ["m_n", "1.67492750056e-27", "kg", "Neutron mass", "Masse du neutron", "Masa del neutrón"],
      ["m_u", "1.66053906892e-27", "kg", "Atomic mass constant", "Constante de masse atomique", "Constante de masa atómica"],
      [r`m_\mu`, "1.883531627e-28", "kg", "Muon mass", "Masse du muon", "Masa del muón"],
      [r`m_\alpha`, "6.6446573450e-27", "kg", "Alpha particle mass", "Masse de la particule alpha", "Masa de la partícula alfa"],
      [r`m_p/m_e`, "1836.152673426", "", "Proton-to-electron mass ratio", "Rapport des masses du proton et de l'électron", "Cociente de masas protón-electrón"],
      [r`e/m_e`, "1.75882000838e11", r`C\,kg^{-1}`, "Electron charge-to-mass ratio", "Rapport charge sur masse de l'électron", "Cociente carga-masa del electrón"],
      ["g_e", "-2.00231930436092", "", "Electron g-factor", "Facteur g de l'électron", "Factor g del electrón"],
      [r`R_\infty`, "10973731.568157", r`m^{-1}`, "Rydberg constant", "Constante de Rydberg", "Constante de Rydberg"],
      [r`R_\infty hc`, "13.605693122990", "eV", "Rydberg energy", "Énergie de Rydberg", "Energía de Rydberg"],
      ["E_h", "4.3597447222060e-18", "J", "Hartree energy", "Énergie de Hartree", "Energía de Hartree"],
      ["a_0", "5.29177210544e-11", "m", "Bohr radius", "Rayon de Bohr", "Radio de Bohr"],
      [r`\mu_B`, "9.2740100657e-24", r`J\,T^{-1}`, "Bohr magneton", "Magnéton de Bohr", "Magnetón de Bohr"],
      [r`\mu_N`, "5.0507837393e-27", r`J\,T^{-1}`, "Nuclear magneton", "Magnéton nucléaire", "Magnetón nuclear"],
      [r`\lambda_C`, "2.42631023538e-12", "m", "Compton wavelength", "Longueur d'onde de Compton", "Longitud de onda de Compton"],
      ["r_e", "2.8179403205e-15", "m", "Classical electron radius", "Rayon classique de l'électron", "Radio clásico del electrón"],
      [r`\sigma_e`, "6.6524587051e-29", r`m^2`, "Thomson cross section", "Section efficace de Thomson", "Sección eficaz de Thomson"],
      [r`1\,\mathrm{eV}`, "1.602176634e-19", "J", "Electronvolt", "Électronvolt", "Electronvoltio"],
    ],
  },
  {
    title: ["Heat, chemistry, quanta", "Chaleur, chimie, quanta", "Calor, química, cuantos"],
    items: [
      ["R", "8.314462618", r`J\,mol^{-1}\,K^{-1}`, "Molar gas constant", "Constante des gaz parfaits", "Constante de los gases ideales"],
      ["F", "96485.33212", r`C\,mol^{-1}`, "Faraday constant", "Constante de Faraday", "Constante de Faraday"],
      [r`\sigma`, "5.670374419e-8", r`W\,m^{-2}\,K^{-4}`, "Stefan–Boltzmann constant", "Constante de Stefan-Boltzmann", "Constante de Stefan-Boltzmann"],
      ["b", "2.897771955e-3", r`m\,K`, "Wien displacement constant", "Constante de Wien", "Constante de Wien"],
      ["V_m", "22.41396954e-3", r`m^3\,mol^{-1}`, "Molar volume of an ideal gas (0 °C, 1 atm)", "Volume molaire d'un gaz parfait (0 °C, 1 atm)", "Volumen molar de un gas ideal (0 °C, 1 atm)"],
      ["n_0", "2.686780111e25", r`m^{-3}`, "Loschmidt constant", "Constante de Loschmidt", "Constante de Loschmidt"],
      [r`\Phi_0`, "2.067833848e-15", "Wb", "Magnetic flux quantum", "Quantum de flux magnétique", "Cuanto de flujo magnético"],
      ["G_0", "7.748091729e-5", "S", "Conductance quantum", "Quantum de conductance", "Cuanto de conductancia"],
      ["R_K", "25812.80745", r`\Omega`, "Von Klitzing constant", "Constante de von Klitzing", "Constante de von Klitzing"],
      ["K_J", "4.835978484e14", r`Hz\,V^{-1}`, "Josephson constant", "Constante de Josephson", "Constante de Josephson"],
      [r`0\,^\circ\mathrm{C}`, "273.15", "K", "Ice point in kelvin", "Zéro Celsius en kelvins", "Cero Celsius en kelvin"],
    ],
  },
  {
    title: ["Earth and sky", "La Terre et le ciel", "La Tierra y el cielo"],
    items: [
      ["g_n", "9.80665", r`m\,s^{-2}`, "Standard acceleration of gravity", "Accélération normale de la pesanteur", "Aceleración estándar de la gravedad"],
      [r`1\,\mathrm{atm}`, "101325", "Pa", "Standard atmosphere", "Atmosphère normale", "Atmósfera estándar"],
      [r`1\,\mathrm{au}`, "149597870700", "m", "Astronomical unit", "Unité astronomique", "Unidad astronómica"],
      [r`1\,\mathrm{ly}`, "9.4607304725808e15", "m", "Light-year", "Année-lumière", "Año luz"],
      [r`M_\odot`, "1.9884e30", "kg", "Mass of the Sun", "Masse du Soleil", "Masa del Sol"],
      [r`L_\odot`, "3.828e26", "W", "Luminosity of the Sun", "Luminosité du Soleil", "Luminosidad del Sol"],
      [r`M_\oplus`, "5.9722e24", "kg", "Mass of the Earth", "Masse de la Terre", "Masa de la Tierra"],
      [r`R_\oplus`, "6.3781e6", "m", "Equatorial radius of the Earth", "Rayon équatorial de la Terre", "Radio ecuatorial de la Tierra"],
    ],
  },
];

export const EQUATIONS: { title: Names; sections: Section<Eq>[] }[] = [
  {
    title: ["Mechanics", "Mécanique", "Mecánica"],
    sections: [
      {
        title: ["Motion", "Mouvement", "Movimiento"],
        items: [
          [r`v = \frac{\Delta x}{\Delta t}`, "Average velocity", "Vitesse moyenne", "Velocidad media"],
          [r`a = \frac{\Delta v}{\Delta t}`, "Average acceleration", "Accélération moyenne", "Aceleración media"],
          [r`v = v_0 + a t`, "Velocity under constant acceleration", "Vitesse sous accélération constante", "Velocidad con aceleración constante"],
          [r`x = x_0 + v_0 t + \frac{1}{2} a t^2`, "Position under constant acceleration", "Position sous accélération constante", "Posición con aceleración constante"],
          [r`v^2 = v_0^2 + 2 a \Delta x`, "Torricelli's equation", "Équation de Torricelli", "Ecuación de Torricelli"],
          [r`R = \frac{v_0^2 \sin 2\theta}{g}`, "Range of a projectile", "Portée d'un projectile", "Alcance de un proyectil"],
          [r`\omega = 2\pi f`, "Angular frequency", "Pulsation", "Frecuencia angular"],
          [r`v = \omega r`, "Speed in circular motion", "Vitesse d'un mouvement circulaire", "Velocidad en movimiento circular"],
          [r`a_c = \frac{v^2}{r}`, "Centripetal acceleration", "Accélération centripète", "Aceleración centrípeta"],
        ],
      },
      {
        title: ["Forces", "Forces", "Fuerzas"],
        items: [
          [r`F = m a`, "Newton's second law", "Deuxième loi de Newton", "Segunda ley de Newton"],
          [r`p = m v`, "Momentum", "Quantité de mouvement", "Cantidad de movimiento"],
          [r`F = \frac{\Delta p}{\Delta t}`, "Force as change of momentum", "Force et variation de quantité de mouvement", "Fuerza y variación del momento"],
          [r`J = F \Delta t`, "Impulse", "Impulsion", "Impulso"],
          [r`W = m g`, "Weight", "Poids", "Peso"],
          [r`F_f = \mu F_N`, "Friction force", "Force de frottement", "Fuerza de rozamiento"],
          [r`F = -k x`, "Hooke's law", "Loi de Hooke", "Ley de Hooke"],
          [r`F_c = \frac{m v^2}{r}`, "Centripetal force", "Force centripète", "Fuerza centrípeta"],
        ],
      },
      {
        title: ["Work and energy", "Travail et énergie", "Trabajo y energía"],
        items: [
          [r`W = F d \cos\theta`, "Work of a force", "Travail d'une force", "Trabajo de una fuerza"],
          [r`E_k = \frac{1}{2} m v^2`, "Kinetic energy", "Énergie cinétique", "Energía cinética"],
          [r`E_p = m g h`, "Gravitational potential energy near the ground", "Énergie potentielle de pesanteur", "Energía potencial gravitatoria cerca del suelo"],
          [r`E_p = \frac{1}{2} k x^2`, "Elastic potential energy", "Énergie potentielle élastique", "Energía potencial elástica"],
          [r`P = \frac{W}{t}`, "Power", "Puissance", "Potencia"],
          [r`P = F v`, "Power of a force", "Puissance d'une force", "Potencia de una fuerza"],
          [r`\eta = \frac{P_{out}}{P_{in}}`, "Efficiency", "Rendement", "Rendimiento"],
        ],
      },
      {
        title: ["Rotation", "Rotation", "Rotación"],
        items: [
          [r`\tau = r F \sin\theta`, "Torque", "Moment d'une force", "Momento de una fuerza"],
          [r`\tau = I \alpha`, "Newton's second law for rotation", "Deuxième loi de Newton en rotation", "Segunda ley de Newton para la rotación"],
          [r`L = I \omega`, "Angular momentum", "Moment cinétique", "Momento angular"],
          [r`E_{rot} = \frac{1}{2} I \omega^2`, "Rotational kinetic energy", "Énergie cinétique de rotation", "Energía cinética de rotación"],
          [r`I = m r^2`, "Moment of inertia of a point mass", "Moment d'inertie d'un point matériel", "Momento de inercia de una masa puntual"],
          [r`I = \frac{2}{5} m r^2`, "Moment of inertia of a solid sphere", "Moment d'inertie d'une boule pleine", "Momento de inercia de una esfera maciza"],
        ],
      },
      {
        title: ["Gravitation", "Gravitation", "Gravitación"],
        items: [
          [r`F = G \frac{m_1 m_2}{r^2}`, "Newton's law of universal gravitation", "Loi de la gravitation universelle", "Ley de la gravitación universal"],
          [r`g = \frac{G M}{r^2}`, "Gravitational field of a mass", "Champ de gravitation d'une masse", "Campo gravitatorio de una masa"],
          [r`E_p = -\frac{G M m}{r}`, "Gravitational potential energy", "Énergie potentielle gravitationnelle", "Energía potencial gravitatoria"],
          [r`v = \sqrt{\frac{G M}{r}}`, "Speed on a circular orbit", "Vitesse sur une orbite circulaire", "Velocidad en una órbita circular"],
          [r`v_e = \sqrt{\frac{2 G M}{r}}`, "Escape velocity", "Vitesse de libération", "Velocidad de escape"],
          [r`T^2 = \frac{4\pi^2}{G M} a^3`, "Kepler's third law", "Troisième loi de Kepler", "Tercera ley de Kepler"],
        ],
      },
      {
        title: ["Oscillations", "Oscillations", "Oscilaciones"],
        items: [
          [r`f = \frac{1}{T}`, "Frequency and period", "Fréquence et période", "Frecuencia y periodo"],
          [r`T = 2\pi\sqrt{\frac{m}{k}}`, "Period of a mass on a spring", "Période d'un ressort", "Periodo de un muelle"],
          [r`T = 2\pi\sqrt{\frac{L}{g}}`, "Period of a simple pendulum", "Période d'un pendule simple", "Periodo de un péndulo simple"],
          [r`x = A \cos(\omega t + \varphi)`, "Simple harmonic motion", "Mouvement harmonique simple", "Movimiento armónico simple"],
          [r`\frac{d^2 x}{d t^2} = -\omega^2 x`, "Harmonic oscillator equation", "Équation de l'oscillateur harmonique", "Ecuación del oscilador armónico"],
        ],
      },
      {
        title: ["Fluids", "Fluides", "Fluidos"],
        items: [
          [r`\rho = \frac{m}{V}`, "Density", "Masse volumique", "Densidad"],
          [r`p = \frac{F}{A}`, "Pressure", "Pression", "Presión"],
          [r`p = p_0 + \rho g h`, "Hydrostatic pressure", "Pression hydrostatique", "Presión hidrostática"],
          [r`F_A = \rho g V`, "Archimedes' principle", "Poussée d'Archimède", "Principio de Arquímedes"],
          [r`A_1 v_1 = A_2 v_2`, "Continuity equation", "Équation de continuité", "Ecuación de continuidad"],
          [r`p + \frac{1}{2}\rho v^2 + \rho g h = C`, "Bernoulli's equation", "Équation de Bernoulli", "Ecuación de Bernoulli"],
          [r`F = 6\pi\eta r v`, "Stokes' law", "Loi de Stokes", "Ley de Stokes"],
          [r`Q = \frac{\pi r^4 \Delta p}{8 \eta L}`, "Poiseuille's law", "Loi de Poiseuille", "Ley de Poiseuille"],
        ],
      },
    ],
  },
  {
    title: ["Heat and waves", "Chaleur et ondes", "Calor y ondas"],
    sections: [
      {
        title: ["Thermodynamics", "Thermodynamique", "Termodinámica"],
        items: [
          [r`p V = n R T`, "Ideal gas law", "Loi des gaz parfaits", "Ley de los gases ideales"],
          [r`p V = N k_B T`, "Ideal gas law with molecules", "Loi des gaz parfaits en molécules", "Ley de los gases ideales con moléculas"],
          [r`Q = m c \Delta T`, "Heat and temperature change", "Chaleur et variation de température", "Calor y variación de temperatura"],
          [r`Q = m L`, "Latent heat", "Chaleur latente", "Calor latente"],
          [r`\Delta U = Q - W`, "First law of thermodynamics", "Premier principe de la thermodynamique", "Primer principio de la termodinámica"],
          [r`\Delta S = \frac{Q}{T}`, "Entropy change at constant temperature", "Variation d'entropie à température constante", "Variación de entropía a temperatura constante"],
          [r`S = k_B \ln \Omega`, "Boltzmann's entropy formula", "Formule de Boltzmann", "Fórmula de Boltzmann"],
          [r`\eta = 1 - \frac{T_C}{T_H}`, "Carnot efficiency", "Rendement de Carnot", "Rendimiento de Carnot"],
          [r`p_1 V_1^\gamma = p_2 V_2^\gamma`, "Adiabatic process", "Transformation adiabatique", "Proceso adiabático"],
          [r`E_k = \frac{3}{2} k_B T`, "Mean kinetic energy of a gas molecule", "Énergie cinétique moyenne d'une molécule", "Energía cinética media de una molécula"],
          [r`v_{rms} = \sqrt{\frac{3 k_B T}{m}}`, "Root-mean-square speed of a gas", "Vitesse quadratique moyenne", "Velocidad cuadrática media"],
          [r`\Delta L = \alpha L_0 \Delta T`, "Linear thermal expansion", "Dilatation thermique linéaire", "Dilatación térmica lineal"],
          [r`P = \frac{k A \Delta T}{d}`, "Heat conduction", "Conduction thermique", "Conducción del calor"],
          [r`P = \sigma A T^4`, "Stefan–Boltzmann law", "Loi de Stefan-Boltzmann", "Ley de Stefan-Boltzmann"],
          [r`\lambda_{max} T = b`, "Wien's displacement law", "Loi de Wien", "Ley de Wien"],
        ],
      },
      {
        title: ["Waves and sound", "Ondes et son", "Ondas y sonido"],
        items: [
          [r`v = f \lambda`, "Wave speed", "Célérité d'une onde", "Velocidad de una onda"],
          [r`k = \frac{2\pi}{\lambda}`, "Wavenumber", "Nombre d'onde", "Número de onda"],
          [r`v = \sqrt{\frac{T}{\mu}}`, "Wave speed on a string", "Célérité sur une corde", "Velocidad en una cuerda"],
          [r`f_o = f_s \frac{v + v_o}{v - v_s}`, "Doppler effect", "Effet Doppler", "Efecto Doppler"],
          [r`I = \frac{P}{4\pi r^2}`, "Intensity of a spherical wave", "Intensité d'une onde sphérique", "Intensidad de una onda esférica"],
          [r`L = 10 \log\frac{I}{I_0}`, "Sound intensity level", "Niveau d'intensité sonore", "Nivel de intensidad sonora"],
        ],
      },
      {
        title: ["Optics", "Optique", "Óptica"],
        items: [
          [r`n = \frac{c}{v}`, "Refractive index", "Indice de réfraction", "Índice de refracción"],
          [r`n_1 \sin\theta_1 = n_2 \sin\theta_2`, "Snell's law", "Loi de Snell-Descartes", "Ley de Snell"],
          [r`\sin\theta_c = \frac{n_2}{n_1}`, "Critical angle", "Angle critique", "Ángulo crítico"],
          [r`\tan\theta_B = \frac{n_2}{n_1}`, "Brewster's angle", "Angle de Brewster", "Ángulo de Brewster"],
          [r`\frac{1}{f} = \frac{1}{d_o} + \frac{1}{d_i}`, "Thin lens equation", "Relation de conjugaison", "Ecuación de las lentes delgadas"],
          [r`m = -\frac{d_i}{d_o}`, "Magnification", "Grandissement", "Aumento lateral"],
          [r`D = \frac{1}{f}`, "Optical power", "Vergence", "Potencia óptica"],
          [r`I = I_0 \cos^2\theta`, "Malus's law", "Loi de Malus", "Ley de Malus"],
          [r`d \sin\theta = m \lambda`, "Diffraction grating", "Réseau de diffraction", "Red de difracción"],
          [r`\Delta y = \frac{\lambda L}{d}`, "Double-slit fringe spacing", "Interfrange des fentes d'Young", "Interfranja de la doble rendija"],
          [r`\sin\theta = 1.22 \frac{\lambda}{D}`, "Rayleigh criterion", "Critère de Rayleigh", "Criterio de Rayleigh"],
        ],
      },
    ],
  },
  {
    title: ["Electricity and magnetism", "Électricité et magnétisme", "Electricidad y magnetismo"],
    sections: [
      {
        title: ["Electrostatics", "Électrostatique", "Electrostática"],
        items: [
          [r`F = \frac{1}{4\pi\varepsilon_0} \frac{q_1 q_2}{r^2}`, "Coulomb's law", "Loi de Coulomb", "Ley de Coulomb"],
          [r`E = \frac{F}{q}`, "Electric field", "Champ électrique", "Campo eléctrico"],
          [r`E = \frac{q}{4\pi\varepsilon_0 r^2}`, "Field of a point charge", "Champ d'une charge ponctuelle", "Campo de una carga puntual"],
          [r`V = \frac{q}{4\pi\varepsilon_0 r}`, "Potential of a point charge", "Potentiel d'une charge ponctuelle", "Potencial de una carga puntual"],
          [r`E = \frac{V}{d}`, "Uniform field between plates", "Champ uniforme entre deux plaques", "Campo uniforme entre placas"],
          [r`C = \frac{Q}{V}`, "Capacitance", "Capacité", "Capacidad"],
          [r`C = \frac{\varepsilon_0 \varepsilon_r A}{d}`, "Parallel-plate capacitor", "Condensateur plan", "Condensador de placas paralelas"],
          [r`E = \frac{1}{2} C V^2`, "Energy stored in a capacitor", "Énergie d'un condensateur", "Energía de un condensador"],
        ],
      },
      {
        title: ["Circuits", "Circuits", "Circuitos"],
        items: [
          [r`I = \frac{\Delta Q}{\Delta t}`, "Electric current", "Intensité du courant", "Intensidad de corriente"],
          [r`V = R I`, "Ohm's law", "Loi d'Ohm", "Ley de Ohm"],
          [r`R = \frac{\rho L}{A}`, "Resistance of a wire", "Résistance d'un fil", "Resistencia de un hilo"],
          [r`P = V I`, "Electric power", "Puissance électrique", "Potencia eléctrica"],
          [r`P = R I^2`, "Joule heating", "Effet Joule", "Efecto Joule"],
          [r`R = R_1 + R_2`, "Resistors in series", "Résistances en série", "Resistencias en serie"],
          [r`\frac{1}{R} = \frac{1}{R_1} + \frac{1}{R_2}`, "Resistors in parallel", "Résistances en parallèle", "Resistencias en paralelo"],
          [r`\tau = R C`, "Time constant of an RC circuit", "Constante de temps d'un circuit RC", "Constante de tiempo de un circuito RC"],
          [r`V = V_0 \exp\left(-\frac{t}{R C}\right)`, "Discharge of a capacitor", "Décharge d'un condensateur", "Descarga de un condensador"],
          [r`X_C = \frac{1}{2\pi f C}`, "Capacitive reactance", "Réactance capacitive", "Reactancia capacitiva"],
          [r`X_L = 2\pi f L`, "Inductive reactance", "Réactance inductive", "Reactancia inductiva"],
          [r`f = \frac{1}{2\pi\sqrt{L C}}`, "Resonant frequency of an LC circuit", "Fréquence propre d'un circuit LC", "Frecuencia de resonancia de un circuito LC"],
        ],
      },
      {
        title: ["Magnetism", "Magnétisme", "Magnetismo"],
        items: [
          [r`F = q v B \sin\theta`, "Magnetic force on a moving charge", "Force magnétique sur une charge", "Fuerza magnética sobre una carga"],
          [r`F = B I L \sin\theta`, "Force on a current-carrying wire", "Force de Laplace", "Fuerza sobre un conductor"],
          [r`r = \frac{m v}{q B}`, "Radius of a charged particle's orbit", "Rayon de la trajectoire d'une particule chargée", "Radio de la órbita de una partícula cargada"],
          [r`B = \frac{\mu_0 I}{2\pi r}`, "Field of a long straight wire", "Champ d'un fil rectiligne", "Campo de un hilo recto"],
          [r`B = \mu_0 n I`, "Field inside a solenoid", "Champ dans un solénoïde", "Campo en un solenoide"],
          [r`\Phi = B A \cos\theta`, "Magnetic flux", "Flux magnétique", "Flujo magnético"],
          [r`\varepsilon = -N \frac{\Delta\Phi}{\Delta t}`, "Faraday's law of induction", "Loi de Faraday", "Ley de Faraday"],
          [r`\frac{V_s}{V_p} = \frac{N_s}{N_p}`, "Ideal transformer", "Transformateur idéal", "Transformador ideal"],
          [r`E = \frac{1}{2} L I^2`, "Energy stored in an inductor", "Énergie d'une bobine", "Energía de una bobina"],
        ],
      },
      {
        title: ["Maxwell's equations", "Équations de Maxwell", "Ecuaciones de Maxwell"],
        items: [
          [r`\nabla \cdot E = \frac{\rho}{\varepsilon_0}`, "Gauss's law", "Théorème de Gauss", "Ley de Gauss"],
          [r`\nabla \cdot B = 0`, "Gauss's law for magnetism", "Conservation du flux magnétique", "Ley de Gauss para el magnetismo"],
          [r`\nabla \times E = -\frac{\partial B}{\partial t}`, "Maxwell–Faraday equation", "Équation de Maxwell-Faraday", "Ecuación de Maxwell-Faraday"],
          [r`\nabla \times B = \mu_0 J + \mu_0 \varepsilon_0 \frac{\partial E}{\partial t}`, "Ampère–Maxwell law", "Équation de Maxwell-Ampère", "Ley de Ampère-Maxwell"],
          [r`c = \frac{1}{\sqrt{\mu_0 \varepsilon_0}}`, "Speed of light from the vacuum constants", "Vitesse de la lumière et constantes du vide", "Velocidad de la luz y constantes del vacío"],
          [r`u = \frac{1}{2}\varepsilon_0 E^2 + \frac{1}{2\mu_0} B^2`, "Energy density of the electromagnetic field", "Densité d'énergie électromagnétique", "Densidad de energía electromagnética"],
        ],
      },
    ],
  },
  {
    title: ["Modern physics", "Physique moderne", "Física moderna"],
    sections: [
      {
        title: ["Relativity", "Relativité", "Relatividad"],
        items: [
          [r`E = m c^2`, "Mass–energy equivalence", "Équivalence masse-énergie", "Equivalencia masa-energía"],
          [r`\gamma = \frac{1}{\sqrt{1 - \frac{v^2}{c^2}}}`, "Lorentz factor", "Facteur de Lorentz", "Factor de Lorentz"],
          [r`\Delta t = \gamma \Delta t_0`, "Time dilation", "Dilatation du temps", "Dilatación del tiempo"],
          [r`L = \frac{L_0}{\gamma}`, "Length contraction", "Contraction des longueurs", "Contracción de la longitud"],
          [r`p = \gamma m v`, "Relativistic momentum", "Quantité de mouvement relativiste", "Momento relativista"],
          [r`E^2 = (p c)^2 + (m c^2)^2`, "Energy–momentum relation", "Relation énergie-impulsion", "Relación energía-momento"],
        ],
      },
      {
        title: ["Quanta", "Quanta", "Cuantos"],
        items: [
          [r`E = h f`, "Planck–Einstein relation", "Relation de Planck-Einstein", "Relación de Planck-Einstein"],
          [r`E = \hbar \omega`, "Photon energy and angular frequency", "Énergie d'un photon et pulsation", "Energía de un fotón y frecuencia angular"],
          [r`E = \frac{h c}{\lambda}`, "Photon energy and wavelength", "Énergie d'un photon et longueur d'onde", "Energía de un fotón y longitud de onda"],
          [r`\lambda = \frac{h}{p}`, "De Broglie wavelength", "Longueur d'onde de de Broglie", "Longitud de onda de De Broglie"],
          [r`E_k = h f - \phi`, "Photoelectric effect", "Effet photoélectrique", "Efecto fotoeléctrico"],
          [r`\Delta\lambda = \frac{h}{m_e c} (1 - \cos\theta)`, "Compton scattering", "Diffusion Compton", "Dispersión Compton"],
          [r`\frac{1}{\lambda} = R_\infty \left(\frac{1}{n_1^2} - \frac{1}{n_2^2}\right)`, "Rydberg formula", "Formule de Rydberg", "Fórmula de Rydberg"],
          [r`E_n = \frac{n^2 h^2}{8 m L^2}`, "Particle in a box", "Particule dans une boîte", "Partícula en una caja"],
          [r`i \hbar \frac{\partial \psi}{\partial t} = H \psi`, "Schrödinger equation", "Équation de Schrödinger", "Ecuación de Schrödinger"],
        ],
      },
      {
        title: ["Nuclei", "Noyaux", "Núcleos"],
        items: [
          [r`N = N_0 \exp(-\lambda t)`, "Radioactive decay law", "Loi de décroissance radioactive", "Ley de desintegración radiactiva"],
          [r`t_{1/2} = \frac{\ln 2}{\lambda}`, "Half-life", "Demi-vie", "Periodo de semidesintegración"],
          [r`A = \lambda N`, "Activity", "Activité", "Actividad"],
          [r`E = \Delta m c^2`, "Binding energy from the mass defect", "Énergie de liaison et défaut de masse", "Energía de enlace y defecto de masa"],
        ],
      },
    ],
  },
  {
    title: ["Geometry", "Géométrie", "Geometría"],
    sections: [
      {
        title: ["Shapes", "Figures", "Figuras"],
        items: [
          [r`A = \pi r^2`, "Area of a disc", "Aire d'un disque", "Área de un círculo"],
          [r`C = 2\pi r`, "Circumference of a circle", "Périmètre d'un cercle", "Longitud de una circunferencia"],
          [r`A = \frac{1}{2} b h`, "Area of a triangle", "Aire d'un triangle", "Área de un triángulo"],
          [r`A = \pi a b`, "Area of an ellipse", "Aire d'une ellipse", "Área de una elipse"],
          [r`V = \frac{4}{3}\pi r^3`, "Volume of a sphere", "Volume d'une boule", "Volumen de una esfera"],
          [r`A = 4\pi r^2`, "Surface area of a sphere", "Aire d'une sphère", "Área de una esfera"],
          [r`V = \pi r^2 h`, "Volume of a cylinder", "Volume d'un cylindre", "Volumen de un cilindro"],
          [r`V = \frac{1}{3}\pi r^2 h`, "Volume of a cone", "Volume d'un cône", "Volumen de un cono"],
        ],
      },
      {
        title: ["Triangles, lines, sums", "Triangles, droites, sommes", "Triángulos, rectas, sumas"],
        items: [
          [r`c^2 = a^2 + b^2`, "Pythagorean theorem", "Théorème de Pythagore", "Teorema de Pitágoras"],
          [r`c^2 = a^2 + b^2 - 2 a b \cos\gamma`, "Law of cosines", "Loi des cosinus", "Teorema del coseno"],
          [r`d = \sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}`, "Distance between two points", "Distance entre deux points", "Distancia entre dos puntos"],
          [r`m = \frac{y_2 - y_1}{x_2 - x_1}`, "Slope of a line", "Pente d'une droite", "Pendiente de una recta"],
          [r`S_n = \frac{n (a_1 + a_n)}{2}`, "Sum of an arithmetic sequence", "Somme d'une suite arithmétique", "Suma de una progresión aritmética"],
          [r`S_n = a_1 \frac{1 - r^n}{1 - r}`, "Sum of a geometric sequence", "Somme d'une suite géométrique", "Suma de una progresión geométrica"],
        ],
      },
    ],
  },
];

/** "6.67430e-11" as LaTeX: 6.67430\times10^{-11}. */
export function texValue(value: string): string {
  const [mantissa, exponent] = value.split("e");
  return exponent ? r`${mantissa}\times10^{${Number(exponent)}}` : mantissa!;
}

export const constantTex = ([symbol, value, unit]: Constant): string => `${symbol} = ${texValue(value)}${unit ? r`\ \mathrm{${unit}}` : ""}`;

const GREEK_TEX: Record<string, string> = {
  α: r`\alpha`, β: r`\beta`, γ: r`\gamma`, δ: r`\delta`, ε: r`\varepsilon`, ζ: r`\zeta`, η: r`\eta`, θ: r`\theta`, ι: r`\iota`, κ: r`\kappa`,
  λ: r`\lambda`, μ: r`\mu`, ν: r`\nu`, ξ: r`\xi`, ρ: r`\rho`, σ: r`\sigma`, τ: r`\tau`, υ: r`\upsilon`, φ: r`\varphi`, χ: r`\chi`,
  ψ: r`\psi`, ω: r`\omega`, Γ: r`\Gamma`, Θ: r`\Theta`, Λ: r`\Lambda`, Ξ: r`\Xi`, Π: r`\Pi`, Σ: r`\Sigma`, Φ: r`\Phi`, Ψ: r`\Psi`,
  Ω: r`\Omega`, ħ: r`\hbar`, ℓ: r`\ell`, "∞": r`\infty`,
};

/** A symbol's internal name (v_0, Δx, D(Q,t), div(E)) back as LaTeX, for the list shown with the question. */
export function symbolTex(name: string, partial: boolean): string {
  const d = /^(D2?)\((.+),(.+)\)$/.exec(name);
  if (d) {
    const mark = partial ? r`\partial ` : "d";
    const two = d[1] === "D2";
    return r`\frac{${mark}${two ? "^2" : ""}${symbolTex(d[2]!, partial)}}{${mark}${symbolTex(d[3]!, partial)}${two ? "^2" : ""}}`;
  }
  const v = /^(div|curl|grad|lap)\((.+)\)$/.exec(name);
  if (v) return `${{ div: r`\nabla\cdot `, curl: r`\nabla\times `, grad: r`\nabla `, lap: r`\nabla^2 ` }[v[1]!]}${symbolTex(v[2]!, partial)}`;
  if (name.startsWith("Δ")) return r`\Delta ${symbolTex(name.slice(1), partial)}`;
  const [base, sub] = name.split(/_(.*)/s) as [string, string | undefined];
  const tex = (s: string): string => [...s].map((c) => (GREEK_TEX[c] ? `${GREEK_TEX[c]} ` : c)).join("").trim();
  return sub ? `${tex(base)}_{${tex(sub)}}` : tex(base);
}

/** The symbols of an equation, in the order they come. */
export function symbolsInOrder(tex: string): string[] {
  const eq = bookEquation(tex);
  const order: string[] = [];
  const walk = (f: Formula): void => {
    if (f.k === "var" && !order.includes(f.name)) order.push(f.name);
    if (f.k === "op") {
      walk(f.a);
      walk(f.b);
    }
    if (f.k === "neg" || f.k === "fn") walk(f.a);
  };
  walk(eq.lhs);
  walk(eq.rhs);
  void symbolsOf;
  return order;
}

export const equationNote = (tex: string): string =>
  symbolsInOrder(tex).map((s) => symbolTex(s, tex.includes(r`\partial`))).join(r`,\ `);

export function buildBook(): VocabFile {
  const entry = (term: string, names: Names, note?: string): VocabFileEntry => ({
    term,
    meaning: names[0],
    translations: { fr: names[1], es: names[2] },
    ...(note ? { note } : {}),
  });
  const titled = (names: Names): { title: string; subtitle: string } => ({ title: names[0], subtitle: `${names[1]} · ${names[2]}` });
  const lessons: VocabFile["lessons"] = [
    {
      ...titled(["Constants", "Constantes", "Constantes"]),
      sections: CONSTANTS.map((s) => ({ ...titled(s.title), entries: s.items.map((c) => entry(constantTex(c), [c[3], c[4], c[5]])) })),
    },
    ...EQUATIONS.map((lesson) => ({
      ...titled(lesson.title),
      sections: lesson.sections.map((s) => ({ ...titled(s.title), entries: s.items.map(([tex, ...names]) => entry(tex, names, equationNote(tex))) })),
    })),
  ];
  const file = {
    format: 2,
    book: {
      id: "physics-formulas",
      title: "Physics: constants and equations",
      kind: "formulas",
      term: FORMULA_LANG,
      meaning: "en",
      credit: "Constants: CODATA 2022 (NIST), IAU nominal values",
    },
    lessons,
  };
  // Through the importer's own reader: what is written is what the server will accept.
  return parseVocabFile(JSON.parse(JSON.stringify(file)));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const book = buildBook();
  mkdirSync(FORMULAS_DIR, { recursive: true });
  writeFileSync(join(FORMULAS_DIR, "physics.json"), `${JSON.stringify({ format: 2, ...book }, null, 1)}\n`);
  const count = book.lessons.flatMap((l) => l.sections.flatMap((s) => s.entries)).length;
  console.log(`content/formulas/physics.json: ${count} entries`);
}
