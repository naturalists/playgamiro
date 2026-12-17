var ctx = myCanvas.getContext("2d");
var FPS = 40;
var jump_amount = -10;
var max_fall_speed = +10;
var acceleration = 1;
var pipe_speed = -2;
var game_mode = "prestart";
var time_game_last_running;
var bottom_bar_offset = 0;
var pipes = [];

function MySprite(img_url) {
  this.x = 0;
  this.y = 0;
  this.visible = true;
  this.velocity_x = 0;
  this.velocity_y = 0;
  this.MyImg = new Image();
  this.MyImg.src = img_url || "";
  this.angle = 0;
  this.flipV = false;
  this.flipH = false;
}
MySprite.prototype.Do_Frame_Things = function () {
  ctx.save();
  ctx.translate(this.x + this.MyImg.width / 2, this.y + this.MyImg.height / 2);
  ctx.rotate((this.angle * Math.PI) / 180);
  if (this.flipV) ctx.scale(1, -1);
  if (this.flipH) ctx.scale(-1, 1);
  if (this.visible)
    ctx.drawImage(this.MyImg, -this.MyImg.width / 2, -this.MyImg.height / 2);
  this.x = this.x + this.velocity_x;
  this.y = this.y + this.velocity_y;
  ctx.restore();
};
function ImagesTouching(thing1, thing2) {
  if (!thing1.visible || !thing2.visible) return false;
  if (
    thing1.x >= thing2.x + thing2.MyImg.width ||
    thing1.x + thing1.MyImg.width <= thing2.x
  )
    return false;
  if (
    thing1.y >= thing2.y + thing2.MyImg.height ||
    thing1.y + thing1.MyImg.height <= thing2.y
  )
    return false;
  return true;
}
function Got_Player_Input(MyEvent) {
  switch (game_mode) {
    case "prestart": {
      game_mode = "running";
      break;
    }
    case "running": {
      bird.velocity_y = jump_amount;
      break;
    }
    case "over":
      if (new Date() - time_game_last_running > 1000) {
        reset_game();
        game_mode = "running";
        break;
      }
  }
  MyEvent.preventDefault();
}
addEventListener("touchstart", Got_Player_Input);
addEventListener("mousedown", Got_Player_Input);
addEventListener("keydown", Got_Player_Input);
function make_bird_slow_and_fall() {
  if (bird.velocity_y < max_fall_speed) {
    bird.velocity_y = bird.velocity_y + acceleration;
  }
  if (bird.y > myCanvas.height - bird.MyImg.height) {
    bird.velocity_y = 0;
    game_mode = "over";
  }
  if (bird.y < 0 - bird.MyImg.height) {
    bird.velocity_y = 0;
    game_mode = "over";
  }
}

function add_pipe(x_pos, top_of_gap, gap_width) {
  var top_pipe = new MySprite();
  top_pipe.MyImg = pipe_piece;
  top_pipe.x = x_pos;
  top_pipe.y = top_of_gap - pipe_piece.height;
  top_pipe.velocity_x = pipe_speed;
  pipes.push(top_pipe);
  var bottom_pipe = new MySprite();
  bottom_pipe.MyImg = pipe_piece;
  bottom_pipe.flipV = true;
  bottom_pipe.x = x_pos;
  bottom_pipe.y = top_of_gap + gap_width;
  bottom_pipe.velocity_x = pipe_speed;
  pipes.push(bottom_pipe);
}
function make_bird_tilt_appropriately() {
  if (bird.velocity_y < 0) {
    bird.angle = -15;
  } else if (bird.angle < 70) {
    bird.angle = bird.angle + 4;
  }
}
function show_the_pipes() {
  for (var i = 0; i < pipes.length; i++) {
    pipes[i].Do_Frame_Things();
  }
}
function check_for_end_game() {
  for (var i = 0; i < pipes.length; i++)
    if (ImagesTouching(bird, pipes[i])) game_mode = "over";
}
function display_intro_instructions() {
  ctx.font = "25px Arial";
  ctx.fillStyle = "red";
  ctx.textAlign = "center";
  ctx.fillText(
    "Press, touch or click to start",
    myCanvas.width / 2,
    myCanvas.height / 4
  );
}
function display_game_over() {
  var score = 0;
  for (var i = 0; i < pipes.length; i++)
    if (pipes[i].x < bird.x) score = score + 0.5;
  ctx.font = "30px Arial";
  ctx.fillStyle = "red";
  ctx.textAlign = "center";
  ctx.fillText("Game Over", myCanvas.width / 2, 100);
  ctx.fillText("Score: " + score, myCanvas.width / 2, 150);
  ctx.font = "20px Arial";
  ctx.fillText("Click, touch, or press to play again", myCanvas.width / 2, 300);
}
function display_bar_running_along_bottom() {
  if (bottom_bar_offset < -23) bottom_bar_offset = 0;
  ctx.drawImage(
    bottom_bar,
    bottom_bar_offset,
    myCanvas.height - bottom_bar.height
  );
}
function reset_game() {
  bird.y = myCanvas.height / 2;
  bird.angle = 0;
  pipes = []; // erase all the pipes from the array
  add_all_my_pipes(); // and load them back in their starting positions
}
function add_all_my_pipes() {
  add_pipe(500, 100, 140);
  add_pipe(800, 50, 140);
  add_pipe(1000, 250, 140);
  add_pipe(1200, 150, 120);
  add_pipe(1600, 100, 120);
  add_pipe(1800, 150, 120);
  add_pipe(2000, 200, 120);
  add_pipe(2200, 250, 120);
  add_pipe(2400, 30, 100);
  add_pipe(2700, 300, 100);
  add_pipe(3000, 100, 80);
  add_pipe(3300, 250, 80);
  add_pipe(3600, 50, 60);
  var finish_line = new MySprite("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20width%3D%2740%27%20height%3D%27480%27%3E%3Crect%20width%3D%2740%27%20height%3D%27480%27%20fill%3D%27%23fff%27/%3E%3Crect%20x%3D%270%27%20y%3D%270%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%2720%27%20y%3D%2720%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%270%27%20y%3D%2740%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%2720%27%20y%3D%2760%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%270%27%20y%3D%2780%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%2720%27%20y%3D%27100%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%270%27%20y%3D%27120%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%2720%27%20y%3D%27140%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%270%27%20y%3D%27160%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%2720%27%20y%3D%27180%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%270%27%20y%3D%27200%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%2720%27%20y%3D%27220%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%270%27%20y%3D%27240%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%2720%27%20y%3D%27260%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%270%27%20y%3D%27280%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%2720%27%20y%3D%27300%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%270%27%20y%3D%27320%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%2720%27%20y%3D%27340%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%270%27%20y%3D%27360%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%2720%27%20y%3D%27380%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%270%27%20y%3D%27400%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%2720%27%20y%3D%27420%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%270%27%20y%3D%27440%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3Crect%20x%3D%2720%27%20y%3D%27460%27%20width%3D%2720%27%20height%3D%2720%27%20fill%3D%27%23222%27/%3E%3C/svg%3E");
  finish_line.x = 3900;
  finish_line.velocity_x = pipe_speed;
  pipes.push(finish_line);
}
var pipe_piece = new Image();
pipe_piece.onload = add_all_my_pipes;
pipe_piece.src = "data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20width%3D%2760%27%20height%3D%27500%27%3E%3Crect%20x%3D%274%27%20width%3D%2752%27%20height%3D%27500%27%20fill%3D%27%233fa34d%27/%3E%3Crect%20y%3D%27474%27%20width%3D%2760%27%20height%3D%2726%27%20fill%3D%27%232f8a3c%27/%3E%3C/svg%3E";
function Do_a_Frame() {
  ctx.clearRect(0, 0, myCanvas.width, myCanvas.height);
  bird.Do_Frame_Things();
  display_bar_running_along_bottom();
  switch (game_mode) {
    case "prestart": {
      display_intro_instructions();
      break;
    }
    case "running": {
      time_game_last_running = new Date();
      bottom_bar_offset = bottom_bar_offset + pipe_speed;
      show_the_pipes();
      make_bird_tilt_appropriately();
      make_bird_slow_and_fall();
      check_for_end_game();
      break;
    }
    case "over": {
      make_bird_slow_and_fall();
      display_game_over();
      break;
    }
  }
}
var bottom_bar = new Image();
bottom_bar.src = "data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20width%3D%271300%27%20height%3D%2725%27%3E%3Crect%20width%3D%271300%27%20height%3D%2725%27%20fill%3D%27%23c9a15a%27/%3E%3Crect%20x%3D%270%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%2723%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%2746%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%2769%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%2792%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27115%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27138%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27161%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27184%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27207%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27230%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27253%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27276%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27299%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27322%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27345%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27368%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27391%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27414%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27437%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27460%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27483%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27506%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27529%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27552%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27575%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27598%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27621%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27644%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27667%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27690%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27713%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27736%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27759%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27782%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27805%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27828%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27851%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27874%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27897%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27920%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27943%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27966%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%27989%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%271012%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%271035%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%271058%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%271081%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%271104%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%271127%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%271150%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%271173%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%271196%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%271219%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%271242%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%271265%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3Crect%20x%3D%271288%27%20width%3D%2712%27%20height%3D%278%27%20fill%3D%27%235aa845%27/%3E%3C/svg%3E";

var bird = new MySprite("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20width%3D%2740%27%20height%3D%2734%27%20viewBox%3D%270%200%20100%20100%27%3E%3Ctext%20x%3D%2750%27%20y%3D%2754%27%20font-size%3D%2782%27%20text-anchor%3D%27middle%27%20dominant-baseline%3D%27middle%27%3E%F0%9F%90%A4%3C/text%3E%3C/svg%3E");
bird.x = myCanvas.width / 3;
bird.y = myCanvas.height / 2;

setInterval(Do_a_Frame, 1000 / FPS);
