# Block Invaders

## Date: 07/08/2022

### By: Austin Taylor

[Website](http://wwww.austinrt.io) |
[GitHub](https://github.com/austin-rt) |
[LinkedIn](https://www.linkedin.com/in/austinrt/)

---

### **_Hosted Site_**

[Block Invaders](https://austin-rt.github.io/blockinvaders/)

[Version 1](https://space_invaders.surge.sh/)

### **_Description_**

This is a multi-level, in-browser version of the classic arcade game Space
Invaders. The user controls a block that can shoot and move left or right while
the enemy descends toward the player. The user automatically moves to the next
level if the player defeats all Invader blocks. As the level increments, the
speed of the invaders' descension and the bullet travel speed increase while the
shooting cooldown time decreases.

### **_Technologies Used_**

- HTML
- CSS
- TypeScript

#### **_Basic Javascript Concepts:_**

Arrays

- `.filter()`
- `.forEach()`

Loops

- `for`
- `while`
- `classList.remove()`
- `classList.add()`
- `setInterval()`
- `clearInterval()`
- `setTimeout()`

### **_Getting Started_**

- Use Left Arrow Key or A Key to move left.
- Use Right Arrow Key or D Key to move right.
- Use Up Arrow Key, Spacebar, or W Key to shoot.

### **_Leaderboard_**

Scores are saved to a top 20 leaderboard, shown on the start page and the
game-over screen. When a game ends with a top 20 score, enter three initials:

- Keyboard: Up and Down Arrow change the letter, Left and Right Arrow (or
  Backspace) change the slot, typing a letter sets it, Enter saves.
- Touch: swipe up or down on a letter to change it, swipe left or right to change
  the slot, or tap the arrows. Tap OK to save.

The board is served by [block-invaders-api](https://github.com/austin-rt/block-invaders-api),
a Cloudflare Worker. `leaderboard.ts` holds the client code and `leaderboard.css`
its styles. A page served from `localhost` can use a local API with
`play.html?api=http://localhost:8787`.

### **_Building_**

`index.js` and `leaderboard.js` are compiled from the `.ts` files and committed,
since GitHub Pages serves them as they are. After changing a `.ts` file, run
`npx -p typescript@5.9.3 tsc` and commit the result. The build check fails a pull
request whose compiled files are out of date.

### **_Known Bugs_**

- The game freezes when level 12 starts: it places `5 x level` invaders on 59
  possible squares, and level 12 needs 60 unique ones.
- If player shoots too fast, the "bullet" class gets stuck on the div until the
  player fires in the same column. Implemented a bullet cooldown as a fix.

### **_Screen Shots_**

##### Landing Page

![block-invaders-landing-page-screenshot](https://i.imgur.com/djPMugs.png 'Landing Page')

##### Gameplay

![block-invaders-gameplay-screenshot](https://i.imgur.com/DZ3vAFo.png 'Gameplay')

##### Shooting

![block-invaders-shooting-screenshot](https://i.imgur.com/mX2PHEU.png 'Shooting')

##### Next Level

![block-invaders-next-level-screenshot](https://i.imgur.com/VFtAp5q.png 'Next Level')

### **_Sources_**

[Ania Kubow's Space Invaders](https://github.com/kubowania/space-invaders)
served as inspiration by using an array to place the invaders and using
<code>classList.remove()</code> and <code>classList.add()</code> to "move"
elements.

### **_Trello Board_**

[Block Invaders Trello Board](https://trello.com/b/u5EUgnZs/space-invaders)

### **_Future Features_**

1. ~~add Hall Of Fame leaderboard~~
2. ~~make mobile friendly~~
3. different themes

### **_License_**

MIT License

###### Copyright &copy; 2022 Austin Taylor
