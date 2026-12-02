# FRANKENAIR — The Air Has a Face

**FRANKENAIR** is a Halloween-inspired interactive air-quality awareness experience where air pollution becomes a creature you can see, confront, and weaken.

🌐 **Live Demo:** https://frank-air-quality.vercel.app

## What is FRANKENAIR?

Air pollution is often presented as numbers and charts. FRANKENAIR turns those numbers into an interactive visual story.

Select a location and the application retrieves a real or modelled air-quality reading. The reading determines the creature's initial threat level and form.

You can then choose from six fictional environmental interventions:

- 🚗 Traffic reduction & public transport
- 🏗️ Construction dust control
- 🔥 Waste-burning prevention
- ⚡ Cleaner energy adoption
- 🏭 Industrial emission control
- 🌳 Urban green spaces

Adjust the intervention intensity and press **Deploy** to trigger the fictional battle.

As the fictional burden score improves, the creature weakens and transforms while the surrounding city responds through changes in fog, atmosphere, lighting, particles, and other visual effects.

> **Important:** The battle simulation is fictional. It does not calculate or claim to change real-world AQI. Real/modelled air-quality data establishes the starting environmental condition.

## Key Features

- 📍 Location search and air-quality data
- 🌍 Real/modelled data with provider fallbacks
- 👻 Five creature forms based on threat level
- ⚔️ Six interactive environmental interventions
- 🎮 Explicit Deploy-based battle interaction
- ✨ Creature reactions, transformations, and defeat states
- 🌫️ Dynamic city fog and environmental atmosphere
- ♿ Keyboard accessibility and reduced-motion support
- 🔒 Server-side handling of protected API credentials
- 🧪 Automated tests and deterministic simulation logic
- 🚀 Public Vercel deployment

## How It Works

```text
Location
   ↓
Air-quality reading
   ↓
Initial threat level
   ↓
Creature form
   ↓
Choose interventions
   ↓
Deploy
   ↓
Fictional simulation
   ↓
Creature weakens / transforms
   ↓
City atmosphere responds
   ↓
Results
```

The architecture deliberately separates real-world environmental data from the fictional battle engine.

### Real / Modelled Data

Air-quality data is used to establish the initial condition and creature threat.

### Fictional Simulation

The battle uses deterministic fictional rules based on the user's intervention choices. It does **not** produce a new real AQI value.

## Technology

FRANKENAIR was built using:

- **React**
- **Vite**
- **JavaScript**
- **Tailwind CSS**
- **Framer Motion**
- **Recharts**
- **Vitest**
- **React Testing Library**
- **Open-Meteo**
- **Vercel**

The project was developed with **Kiro**, using Specs, Steering, and Kiro Agents to plan, implement, test, and iterate on the application.

## Project Structure

```text
src/
├── components/       # UI and visual components
├── data/             # AQI data, interventions, disclaimers and content
├── providers/        # Air-quality data providers
├── simulation/       # Deterministic fictional battle engine
├── hooks/            # Application state and interaction hooks
├── visual/           # Creature and city visual state
└── ...

api/
└── ...               # Server-side API handlers

.kiro/
├── specs/            # Project requirements, design and tasks
└── steering/         # Project-wide development guidance
```

## Running Locally

### Requirements

- Node.js 22+
- npm

### Installation

```bash
git clone https://github.com/zainab-mirza/frank-air-quality.git
cd frank-air-quality
npm install
```

### Environment

Create a `.env.local` file if required for local provider development.

**Do not commit API keys or secrets to GitHub.**

The public production deployment does not require exposing the WAQI token to the browser.

### Start Development Server

```bash
npm run dev
```

Then open the local Vite development URL shown in the terminal.

### Run Tests

```bash
npm test
```

### Build

```bash
npm run build
```

## Project Status

FRANKENAIR is a working public web application built for **Kiroween 2026**.

The project is open source and developed as a three-person team using Kiro.

## Team

FRANKENAIR was developed collaboratively by a three-person team.

Each team member contributed to planning, development, testing, design, and refinement of the project.

## License

This project is open source under the **MIT License**.

See the [`LICENSE`](./LICENSE) file for details.

## Built with Kiro

Kiro was used throughout the project to help turn the concept into a structured, tested application.

We used:

- **Kiro Specs** — requirements, design, and implementation planning
- **Kiro Steering** — project-wide technical and product guidance
- **Kiro Agents** — implementation, testing, troubleshooting, and iterative development

Our workflow followed:

**Requirements → Design → Implementation → Testing → Review → Iteration**

---

**FRANKENAIR — The air has a face.**
