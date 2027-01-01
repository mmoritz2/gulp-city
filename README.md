# Gulp City

You are a hole. Ride around a big seaside city with a fairground, a zoo, an airfield and a rocket pad, swallow everything that fits, grow, and spit it back at your rivals. When you want a change of scene, there is a Moon base and a Candy land too.

**Play it here: https://mmoritz2.github.io/gulp-city/**

It runs in the browser on computers, phones and tablets. Nothing to install.

## Play with friends

1. Press **Play with friends**, then **Start a room**.
2. Send the link (or read out the five letter code).
3. Pick a game and press **Start**. Friends can also join halfway through.

Up to eight people can play, on any mix of phones and computers, and computer holes fill the empty places, twelve holes in all. The person who started the room is the host: if they close the game, the room closes.

There is no game server. The players' browsers connect straight to each other, which means they can see each other's internet address, so share a room with people you know. [PeerJS](https://peerjs.com/) introduces the browsers to each other. Some work and school networks block this kind of connection.

## Controls

| | Computer | Phone or tablet |
|---|---|---|
| Steer | Mouse or WASD | Drag anywhere |
| Boost | Hold the mouse button or Shift | Hold Boost |
| Spit | E or right-click | Tap Spit |
| Vortex | Q, when it is full | Tap Vortex |
| Taunt | T | Tap the face |

Boost into a rival to steal their hat. If someone swallows you, hammer Spit to break out.

## Ways to play

- **Battle**: two minutes, most points wins.
- **Hole ball**: four against four with a giant football. Knock it into the other team's hole. Boost into the ball to shoot, or spit at it from further away. A golden ball counts double, and if it is level at the end, the next goal wins.
- **Bosses**: you, your friends and a few computer holes against one enormous hole. Ten bosses, each with its own tricks. Spit at it, knock its shots back, boost into it while it is dizzy, and swallow it when it shrinks. You can play these online too.
- **Daily city**: one city, one odd rule and one super upgrade, the same for everybody that day. You get 90 seconds and up to three stars, and you can share your score.
- **Teams**: red against blue.
- **Knockout**: last place is out, round after round.
- **Mayhem**: random rules.
- **Dares**: 18 mini games worth up to three stars each.
- **Solo**: clear the whole city as fast as you can.

## Where to play

Pick a place or a kind of weather from the menu, or let the game surprise you.

- **The city**: by day, at sunset, in the rain, in the snow or at midnight.
- **Moon base**: domes, rovers and astronauts. Everything falls slowly and people bounce.
- **Candy land**: gingerbread houses, lollipop trees and candy rain.

## Things to look out for

- The city is laid out differently every match. The map in the corner shows where everything is and darkens as it gets eaten.
- Clear a whole block for a bonus.
- A giant piñata hops through the streets late in a match. Boost into it or spit at it until it bursts into sweets.
- Eat a hundred things in a row to go into a frenzy, which pulls more in and pays more.
- You pick an upgrade four times in a match. Some pairs combine into a super upgrade, and the card tells you which.
- From 30 December to 2 January there is a New Year's party, with fireworks and a mirror ball for the last ten seconds.
- Beating bosses unlocks three hats that you can't get any other way.
- Ten landmarks, from the carousel to the giant tower, each earn a star the first time you eat one.
- Stampedes, a runaway Ferris wheel and a rocket launch turn up mid-match, along with trains, UFOs, a giant lizard and more.

## Running it yourself

Open `index.html` in a browser. There is no build step. It loads [three.js](https://threejs.org/), one font and (only when you play online) PeerJS from the web, so it needs a connection.
