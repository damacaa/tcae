const ID_BATA = 0;
const ID_CALZAS = 1;
const ID_GAFAS = 2;
const ID_MASCARILLA = 3;
const ID_GORRO = 4;
const ID_GUANTES = 5;

class Player extends Phaser.GameObjects.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'player');
    this.scene = scene;
    this.scene.add.existing(this);
    this.scene.entities.push(this);

    this.setOrigin(0.4, 0.5);
    this.setDepth(9);

    this.foundRoute = false;
    this.showWay = false;
    this.item = null;

    this.garments = [];
    for (let i = 0; i <= 5; i++) {
      let g = new Garment(scene, x, y, i, this);
      g.visible = false;
      this.garments.push(g);
    }

    this.scene.anims.create({
      key: 'walk',
      frames: this.scene.anims.generateFrameNumbers('player', { start: 0, end: 3 }),
      frameRate: 4,
      repeat: -1
    });

    this.scene.anims.create({
      key: 'idle',
      frames: this.scene.anims.generateFrameNumbers('player', { start: 1, end: 1 }),
      frameRate: 4,
      repeat: -1
    });

    this.scene.anims.create({
      key: 'walkTrash',
      frames: this.scene.anims.generateFrameNumbers('player', { start: 28, end: 31 }),
      frameRate: 4,
      repeat: -1
    });

    this.scene.anims.create({
      key: 'idleTrash',
      frames: this.scene.anims.generateFrameNumbers('player', { start: 29, end: 29 }),
      frameRate: 4,
      repeat: -1
    });

    this.PlayAnim('idle', true);

    this.speed = 28;
    this.dirX = 0;
    this.dirY = 0;
    this.way = [];
    this.steps = [];
    this.carriesTrash = false;
    this.trashId = 0;
    this.trashPatient = null;
    this.firstBag = false;
    this.secondBag = false;
  }

  FindWay(world, endX, endY, item) {

    if (this.showWay) {
      for (let s of this.steps) {
        s.destroy();
      }
    }

    this.item = item;
    this.foundRoute = false;
    this.way = [];
    this.steps = [];

    if (!world || endX < 0 || endX >= world.length || endY < 0 || endY >= world[0].length) {
      return;
    }

    if (world[endX][endY] == 0) {
      let columns = world.length;
      let rows = world[0].length;

      let startX = Math.round((this.x - 8) / 16);
      let startY = Math.round((this.y + 8) / 16);

      startX = Math.max(0, startX);
      startY = Math.max(0, startY);

      startX = Math.min(startX, columns - 1);
      startY = Math.min(startY, rows - 1);

      //Inicialización del mundo con todas las células nuertas
      let cells = new Array(columns);

      //Rellena el array de arrays para hacer una matriz
      for (var i = 0; i < cells.length; i++) {
        cells[i] = new Array(rows);
      }

      for (let i = 0; i < columns; i++) {
        for (let j = 0; j < rows; j++) {
          cells[i][j] = new Cell(world[i][j], i, j);
        }
      }

      //-1 pared
      //0 libre
      //1 actual
      //2 final
      //3
      //4 pared

      if (cells[startX][startY].state != 0) {
        for (let i = -1; i <= 1; i++) {
          for (let j = -1; j <= 1; j++) {
            if (startX + i >= 0 && startX + i < columns && startY + j >= 0 && startY + j < rows && world[startX + i][startY + j] == 0) {
              startX = startX + i;
              startY = startY + j;
            }
          }
        }
      }

      cells[startX][startY].state = 1;
      cells[endX][endY].state = 2;
      let start = new Node(cells[startX][startY], null);


      start.ComputeFScore(endX, endY);

      let openList = [];
      openList.push(start);

      let current = openList[0];

      let count = 0;
      while (openList.length > 0 && count < 1000) {
        count++;
        current.cell.state = 4;

        let minF = Infinity;
        openList.forEach(n => {
          if (n.f < minF) {
            minF = n.f;
            current = n;
          }
        });

        current.cell.state = 1;

        let index = openList.indexOf(current);
        if (index > -1) {
          openList.splice(index, 1);
        }

        if (current.x == endX && current.y == endY) {
          while (current.parent) {
            let w = { x: current.x * 16 + 8, y: current.y * 16 - 8 };
            if (this.showWay) {
              this.steps.push(this.scene.add.rectangle(w.x, w.y, 3, 3, 0xffffff).setDepth(10).setOrigin(0.5, 0.5).setAlpha(0.1));
            }
            this.way.push(w);
            current = current.parent;
          }
          this.foundRoute = true;
          return;
        } else {
          for (let i = -1; i < 2; i++) {
            for (let j = -1; j < 2; j++) {

              if (Math.abs(i + j) == 1) {//Not checking self i != 0 || j != 0 //Math.abs(i + j) == 1
                let currentX = current.x + i;
                let currentY = current.y + j;

                if (currentX >= 0 && currentX < columns && currentY >= 0 && currentY < rows) {//add "&& i!=j" to avoid diagonals
                  let neighbour = cells[currentX][currentY];

                  if (neighbour.state == 0 || neighbour.state == 2) {
                    neighbour.state = 3;

                    let newNode = new Node(neighbour, current);
                    let cost = neighbour.cost;

                    newNode.ComputeFScore(endX, endY, cost);
                    openList.push(newNode);
                  }
                  cells[current.x + i][current.y + j] = neighbour;
                }
              }
            }
          }
        }
      }
    }
    //console.log(":(");
  }

  StopMoving() {
    this.way = [];
    this.item = null;
    this.dirX = 0;
    this.dirY = 0;
    this.foundRoute = false;
    if (this.showWay) {
      for (let s of this.steps) {
        s.destroy();
      }
      this.steps = [];
    }
    this.PlayAnim('idle', true);
  }

  Update(time, delta) {
    if (!this.scene || !this.foundRoute) { return; }

    let clampedDelta = Math.min(delta, 50);
    let step = (clampedDelta * this.speed) / 100;

    if (this.way.length >= 1) {
      let idx = this.way.length - 1;
      let target = this.way[idx];
      let difX = target.x - this.x;
      let difY = target.y - this.y;
      let dist = Math.hypot(difX, difY);

      if (dist <= step || dist <= 0.5) {
        this.x = target.x;
        this.y = target.y;
        this.way.pop();
        if (this.showWay && this.steps.length > 0) {
          let s = this.steps.pop();
          if (s) s.destroy();
        }
        if (this.way.length >= 1) {
          this.PlayAnim("walk", true);
        }
      } else {
        this.PlayAnim("walk", true);
        if (Math.abs(difX) > 0.5) {
          if (difX > 0) {
            this.dirX = 1;
            this.flipX = false;
            this.setOrigin(0.4, 0.5);
          } else {
            this.dirX = -1;
            this.flipX = true;
            this.setOrigin(0.6, 0.5);
          }
        } else {
          this.dirX = 0;
        }
        this.dirY = difY > 0 ? 1 : (difY < 0 ? -1 : 0);

        this.x += (difX / dist) * step;
        this.y += (difY / dist) * step;
      }
    } else {
      this.dirX = 0;
      this.dirY = 0;
      this.foundRoute = false;
      this.PlayAnim('idle', true);
      if (this.item) {
        let targetItem = this.item;
        this.item = null;
        targetItem.Interact();
      }
    }
  }

  PlayAnim(key, bool) {
    if (this.firstBag || this.secondBag) {
      this.anims.play(key + "Trash", bool);
    } else {
      this.anims.play(key, bool);
    }
    for (const g of this.garments) {
      g.PlayAnim(key, bool);
    }
  }

  GetX() {
    return Math.floor(this.x / 16);
  }

  GetY() {
    return Math.floor(this.y / 16);
  }

  PutOn(idx) {
    let succes = !this.garments[idx].visible;
    this.garments[idx].visible = true;
    if (ui) ui.UpdateStatusHUD();
    return succes;
  }

  Remove(idx) {
    this.garments[idx].visible = false;
    if (ui) ui.UpdateStatusHUD();
  }

  Wears(idx) {
    if (idx < 0 || idx >= this.garments.length)
      return false;

    return this.garments[idx].visible;
  }

  WornCount() {
    let count = 0;
    for (const g of this.garments) {
      if (g.visible) count++;
    }
    return count;
  }

  WearsAnyClothes() {
    for (const g of this.garments) {
      if (g.visible) { return true; }
    }
    return false;
  }

  RemoveAllClothes() {
    for (const g of this.garments) {
      g.visible = false;
    }
    if (ui) ui.UpdateStatusHUD();
  }

  CarryTrash(illnessType, patient = null) {
    this.carriesTrash = true;
    this.trashPatient = patient;
    let proto = ISOLATION_PROTOCOLS[illnessType];
    this.trashId = proto ? proto.container : 1;
    if (ui) {
      ui.EnableTrashIcon();
      ui.UpdateStatusHUD();
    }
    this.PlayAnim("idle", true);
  }

  ThrowTrash() {
    this.trashId = 0;
    this.trashPatient = null;
    this.firstBag = false;
    this.secondBag = false;
    this.carriesTrash = false;
    if (ui) {
      ui.DisableTrashIcon();
      ui.UpdateStatusHUD();
    }
    this.PlayAnim("idle", true);
  }
}

class Garment extends Phaser.GameObjects.Sprite {
  constructor(scene, x, y, id, player) {
    super(scene, x, y, 'player');
    this.scene = scene;
    this.scene.add.existing(this);
    this.scene.entities.push(this);

    this.player = player;

    this.id = id + 1;
    let idx = this.id * 4;

    this.scene.anims.create({
      key: 'walk' + this.id,
      frames: this.scene.anims.generateFrameNumbers('player', { start: idx, end: idx + 3 }),
      frameRate: 4,
      repeat: -1
    });

    this.scene.anims.create({
      key: 'idle' + this.id,
      frames: this.scene.anims.generateFrameNumbers('player', { start: idx + 1, end: idx + 1 }),
      frameRate: 4,
      repeat: -1
    });

    this.setOrigin(0.5, 0.5);
    this.setDepth(10);
  }

  Update() {
    this.x = this.player.x;
    this.y = this.player.y;
    this.flipX = this.player.flipX;
    this.setOrigin(this.player.originX, this.player.originY);
    //console.log(this.player);
  }

  PlayAnim(key, bool) {
    this.anims.play(key + this.id, bool);
  }
}