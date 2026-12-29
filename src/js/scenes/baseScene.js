class BaseScene extends Phaser.Scene {
    constructor() {
        super("game");
        this.player;
        this.fading;
        this.gamepad;
    }

    create() {
        currentScene = this;
        currentRoom = null;
        this.entities = [];

        this.pause = false;
        this.gameEnded = false;
        this.clothes = [];
        this.rooms = [];

        this.fail = false;
        this.actionsDone = 0;
        this.days = 1;
        this.bestDay = this.LoadBestDay();

        this.camera = this.cameras.main;
        this.camera.setOrigin(0.5, 0.5);
        this.camera.setBackgroundColor('#faaf89');
        this.fading = false;
        this.camera.fadeIn(400);
        this.camera.once('camerafadeincomplete', () => {
            this.fading = false;
        });

        this.pointer = this.input.activePointer;
        this.LoadTileMap();
        this.CreatePressureVentTextures();

        // Waste containers with visible numeric labels
        for (let index = 1; index <= 4; index++) {
            let cx = 16 * (39 + index);
            let cy = 146;
            let container = this.AddItem(cx, cy, "container" + index);
            container.name = "Contenidor tipus " + index;
            container.Interact = function () {
                let thrown = currentScene.gameManager.CheckTrash(index, currentScene.player);
                if (thrown) {
                    currentScene.CheckMistakes();
                    if (!currentScene.gameEnded && currentScene.actionsDone >= MAX_PATIENTS) {
                        currentScene.CompleteDay();
                    }
                }
            };

            this.add.rectangle(cx + 8, cy - 10, 16, 16, 0x222244, 0.9)
                .setDepth(4).setOrigin(0.5);
            this.add.text(cx + 8, cy - 10, "" + index, {
                fontFamily: 'BetterPixelsAcce',
                fontSize: '16px',
                color: '#ffffff',
                align: 'center'
            }).setDepth(5).setOrigin(0.5).setResolution(1);
        }

        // Waste room sign
        this.add.rectangle(16 * 42, 120, 62, 16, 0x222244, 0.9)
            .setDepth(4).setOrigin(0.5);
        this.add.text(16 * 42, 120, "RESIDUS", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: '#ffffff',
            align: 'center'
        }).setDepth(5).setOrigin(0.5).setResolution(1);

        // Sinks
        let sink = this.AddItem(16 * 4, 11 * 16, "sink");
        sink.name = "Llavar-se les mans";
        sink.Interact = function () {
            ui.ShowSink();
        };
        sink = this.AddItem(16 * 39, 13 + (11 * 25), "sink");
        sink.name = "Llavar-se les mans";
        sink.Interact = function () {
            ui.ShowSink();
        };

        this.player = new Player(this, 16, (this.map.height - 2) * 16);
        this.camera.startFollow(this.player);

        this.gameManager = new GameManager(this);

        this.input.on('pointerdown', function (pointer) {
            if (!this.pause && !this.gameEnded && !this.fading && (!ui || !ui.activeModal)) {
                if (pointer.y <= 24) return;
                if (ui && ui.wasteArrowBg && ui.wasteArrowBg.visible && ui.wasteArrowBg.getBounds().contains(pointer.x, pointer.y)) return;
                let x = Math.floor(pointer.worldX / 16);
                let y = Math.floor(pointer.worldY / 16);
                this.ManageInput(x, y);
            }
        }, this);

        this.clickSound = this.sound.add('clickSound', {
            loop: false
        });

        ui.EnableGameUI();
        ui.UpdateDay(this.days);
        ui.UpdateStatusHUD();
        ui.ShowSelectedItem("");
        ui.ShowRoomManager();
    }

    Reset() {
        this.actionsDone = 0;
        currentRoom = null;

        this.player.StopMoving();
        this.player.RemoveAllClothes();
        this.player.ThrowTrash();
        this.player.x = 16;
        this.player.y = (this.map.height - 2) * 16;

        for (let i = 0; i < this.rooms.length; i++) {
            this.rooms[i].Destroy();
        }

        for (let i = 6; i < 38; i++) {
            for (let j = 0; j < this.map.height; j++) {
                this.items[i][j] = null;
                let wTile = this.wallLayer.getTileAt(i, j);
                this.world[i][j] = (wTile && wTile.index != 1) ? 4 : 0;
            }
        }

        this.rooms = [];
        this.gameManager.Reset();
        ui.UpdateStatusHUD();
    }

    CreatePressureVentTextures() {
        // Build a crisp pixel-art 30x26 vent spritesheet:
        // frames 0-3: positive pressure (green '+', clockwise fan, arrows blowing OUT/down)
        // frames 4-7: negative pressure (red '-', counter-clockwise fan, wisps sucked IN/up)
        // frame 8:    no pressure (dim off indicator, static grey blades, no airflow)
        const fw = 30;
        const fh = 26;
        const totalFrames = 9;
        const texKey = 'pressureVents';

        if (!this.textures.exists(texKey)) {
            let canvasTex = this.textures.createCanvas(texKey, fw * totalFrames, fh);
            let ctx = canvasTex.getContext();
            ctx.imageSmoothingEnabled = false;

            const px = (ox, x, y, w, h, color) => {
                ctx.fillStyle = color;
                ctx.fillRect(ox + x, y, w, h);
            };

            const drawBlade = (ox, cx, cy, pts, color) => {
                ctx.fillStyle = color;
                for (const [dx, dy] of pts) {
                    ctx.fillRect(ox + cx + dx, cy + dy, 1, 1);
                }
            };

            // 4 fan blade rotation poses (centered around hub 11, 7 inside 3..19 x 3..11)
            const bladePoses = [
                // 0: horizontal/vertical (+)
                [[-6,0],[-5,0],[-4,0],[-3,0],[-2,0], [2,0],[3,0],[4,0],[5,0],[6,0],
                 [0,-3],[0,-2], [0,2],[0,3], [-5,-1],[5,1]],
                // 1: slight clockwise tilt
                [[-6,-1],[-5,-1],[-4,-1],[-3,0],[-2,0], [2,0],[3,0],[4,1],[5,1],[6,1],
                 [1,-3],[1,-2],[2,-2], [-1,3],[-1,2],[-2,2]],
                // 2: diagonal (x)
                [[-5,-2],[-4,-2],[-3,-1],[-2,-1], [2,1],[3,1],[4,2],[5,2],
                 [2,-2],[3,-2],[4,-3],[5,-3], [-2,2],[-3,2],[-4,3],[-5,3]],
                // 3: steep tilt
                [[-6,1],[-5,1],[-4,1],[-3,0],[-2,0], [2,0],[3,0],[4,-1],[5,-1],[6,-1],
                 [-1,-3],[-1,-2],[-2,-2], [1,3],[1,2],[2,2]]
            ];

            const drawHousing = (ox, mode) => {
                // Outer steel bezel (x: 1..28, y: 1..13)
                px(ox, 1, 1, 28, 13, '#5d6b80');
                px(ox, 1, 1, 28, 1, '#9aa8bc');
                px(ox, 1, 13, 28, 1, '#2d3548');
                px(ox, 1, 1, 1, 13, '#7b8aa0');
                px(ox, 28, 1, 1, 13, '#3b4658');

                // Dark inner fan recess (x: 3..19, y: 3..11)
                px(ox, 3, 3, 17, 9, '#151a2e');

                // Right-side indicator panel (x: 21..27, y: 3..11)
                px(ox, 21, 3, 7, 9, '#151a2e');
                if (mode === 'pos') {
                    // Crisp green '+' (5x5 centered at x=24, y=7)
                    px(ox, 22, 6, 5, 3, '#2f8f5b');
                    px(ox, 23, 5, 3, 5, '#2f8f5b');
                    px(ox, 22, 7, 5, 1, '#9bf0c0');
                    px(ox, 24, 5, 1, 5, '#9bf0c0');
                } else if (mode === 'neg') {
                    // Crisp red '-' (5x1 centered at x=24, y=7)
                    px(ox, 22, 6, 5, 3, '#b83b4a');
                    px(ox, 22, 7, 5, 1, '#ffb3ba');
                } else {
                    // Dim off dot
                    px(ox, 23, 7, 3, 1, '#3d4759');
                }

                // Subtle bottom grille slot shadows
                px(ox, 4, 12, 15, 1, '#1b2234');
            };

            const drawAirArrows = (ox, mode, phase) => {
                // 3 crisp airflow lanes below the vent lip (y: 14..25)
                const lanes = [6, 11, 16];
                const color = mode === 'pos' ? '#9bf0c0' : '#ffb3ba';
                const trail = mode === 'pos' ? '#46b878' : '#d95763';

                for (let li = 0; li < lanes.length; li++) {
                    let lx = lanes[li];
                    let p = (phase + (li % 2) * 2) % 4;
                    if (mode === 'pos') {
                        // Blowing OUT/down from vent into corridor
                        let headY = 16 + p * 2;
                        px(ox, lx, Math.max(14, headY - 3), 1, 3, trail);
                        if (headY <= 24) {
                            px(ox, lx, headY, 1, 1, color);
                            px(ox, lx - 1, headY - 1, 1, 1, color);
                            px(ox, lx + 1, headY - 1, 1, 1, color);
                        }
                    } else if (mode === 'neg') {
                        // Sucking IN/up from corridor into the vent
                        let headY = 23 - p * 2;
                        if (headY + 1 <= 25) {
                            px(ox, lx, headY + 1, 1, Math.min(3, 26 - (headY + 1)), trail);
                        }
                        if (headY >= 14) {
                            px(ox, lx, headY, 1, 1, color);
                            px(ox, lx - 1, headY + 1, 1, 1, color);
                            px(ox, lx + 1, headY + 1, 1, 1, color);
                        }
                    }
                }
            };

            // Frames 0-3: Positive pressure (blowing OUT/down)
            for (let i = 0; i < 4; i++) {
                let ox = i * fw;
                drawHousing(ox, 'pos');
                drawBlade(ox, 11, 7, bladePoses[i], '#c5d3e6');
                px(ox, 10, 6, 3, 3, '#9aa8bc');
                px(ox, 11, 7, 1, 1, '#e8f1fa');
                drawAirArrows(ox, 'pos', i);
            }

            // Frames 4-7: Negative pressure (pulling IN/up, reverse blade rotation)
            for (let i = 0; i < 4; i++) {
                let ox = (4 + i) * fw;
                drawHousing(ox, 'neg');
                drawBlade(ox, 11, 7, bladePoses[(4 - i) % 4], '#c5d3e6');
                px(ox, 10, 6, 3, 3, '#9aa8bc');
                px(ox, 11, 7, 1, 1, '#e8f1fa');
                drawAirArrows(ox, 'neg', i);
            }

            // Frame 8: No pressure (static grey fan, no arrows)
            let oxOff = 8 * fw;
            drawHousing(oxOff, 'off');
            drawBlade(oxOff, 11, 7, bladePoses[0], '#58657a');
            px(oxOff, 10, 6, 3, 3, '#6c7a8e');

            canvasTex.refresh();

            // Register frame rects explicitly so spritesheet animations work cleanly
            let tex = this.textures.get(texKey);
            for (let i = 0; i < totalFrames; i++) {
                tex.add(i, 0, i * fw, 0, fw, fh);
            }
        }

        if (!this.anims.exists('vent_pos')) {
            this.anims.create({
                key: 'vent_pos',
                frames: [
                    { key: texKey, frame: 0 },
                    { key: texKey, frame: 1 },
                    { key: texKey, frame: 2 },
                    { key: texKey, frame: 3 }
                ],
                frameRate: 7,
                repeat: -1
            });
        }
        if (!this.anims.exists('vent_neg')) {
            this.anims.create({
                key: 'vent_neg',
                frames: [
                    { key: texKey, frame: 4 },
                    { key: texKey, frame: 5 },
                    { key: texKey, frame: 6 },
                    { key: texKey, frame: 7 }
                ],
                frameRate: 7,
                repeat: -1
            });
        }
        if (!this.anims.exists('vent_off')) {
            this.anims.create({
                key: 'vent_off',
                frames: [{ key: texKey, frame: 8 }],
                frameRate: 1,
                repeat: 0
            });
        }
    }

    LoadTileMap() {
        this.map = this.make.tilemap({
            key: "hospital"
        });
        this.tiles = this.map.addTilesetImage('sprites', 'atlas_extruded', 16, 16, 1, 2);
        this.wallLayer = this.map.createLayer('Walls', this.tiles, 0, 0).setDepth(-1);
        this.itemLayer = this.map.createLayer('Items', this.tiles, 0, 0).setDepth(1);

        let columns = this.map.width;
        let rows = this.map.height;

        this.world = new Array(columns);
        this.items = new Array(columns);

        for (let i = 0; i < this.world.length; i++) {
            this.world[i] = new Array(rows);
            this.items[i] = new Array(rows);
        }

        for (let i = 0; i < columns; i++) {
            for (let j = 0; j < rows; j++) {
                let wTile = this.wallLayer.getTileAt(i, j);
                this.world[i][j] = 0;
                if (wTile && wTile.index != 1) {
                    this.world[i][j] = 4;
                }
            }
        }

        this.camera.setBounds(0, 0, this.map.width * 16, this.map.height * 16);
    }

    AddItem(x, y, sprite, isItem = true) {
        let item = this.add.sprite(x, y, sprite).setDepth(1).setOrigin(0);

        let tx = Math.floor(x / 16);
        let ty = Math.floor(y / 16);
        let w = Math.ceil(item.width / 16);
        let h = Math.ceil(item.height / 16);

        for (let i = tx; i < tx + w; i++) {
            for (let j = ty; j < ty + h; j++) {
                if (i >= 0 && i < this.world.length && j >= 0 && j < this.world[0].length) {
                    this.world[i][j] = 4;
                    if (isItem) {
                        this.items[i][j] = item;
                    }
                }
            }
        }

        return item;
    }

    update(time, delta) {
        if (this.pause || this.gameEnded) {
            if (ui) ui.UpdateWasteArrow(false);
            return;
        }

        this.entities.forEach(element => element.Update(time, delta));

        let x = Math.floor(this.pointer.worldX / 16);
        let y = Math.floor(this.pointer.worldY / 16);

        if (x >= 0 && x < this.items.length && y >= 0 && y < this.items[0].length) {
            let item = this.items[x][y];
            if (item && item.name) {
                ui.ShowSelectedItem(item.name);
            } else {
                ui.ShowSelectedItem("");
            }
        } else {
            ui.ShowSelectedItem("");
        }

        if (ui) {
            let wasteOffscreen = this.player.carriesTrash && this.camera.worldView.right < 640;
            ui.UpdateWasteArrow(wasteOffscreen);
        }
    }

    WalkToWasteRoom() {
        if (this.pause || this.gameEnded || !this.player) return;
        if (currentRoom !== null) {
            if (ui) ui.ShowMessage("Ix primer de l'habitació per a anar als residus", "info");
            return;
        }
        let target = this.FindNearestWalkableTile(41, 12);
        if (target) {
            this.PlayClickSound();
            this.player.FindWay(this.world, target.x, target.y, null);
        }
    }

    LoadBestDay() {
        try {
            let saved = parseInt(localStorage.getItem('tcae_best_day'), 10);
            return isNaN(saved) || saved < 0 ? 0 : saved;
        } catch (e) {
            return 0;
        }
    }

    SaveBestDay(day) {
        if (day > this.bestDay) {
            this.bestDay = day;
            try {
                localStorage.setItem('tcae_best_day', String(this.bestDay));
            } catch (e) {
                // ignore storage errors
            }
        }
    }

    LoadScene(key) {
        if (!this.fading) {
            this.fading = true;
            this.camera.fadeOut(400);
            this.entities = [];
            this.camera.once('camerafadeoutcomplete', () => {
                this.scene.start(key);
            });
        }
    }

    FindNearestWalkableTile(x, y) {
        let cols = this.world.length;
        let rows = this.world[0].length;
        x = Math.max(0, Math.min(x, cols - 1));
        y = Math.max(0, Math.min(y, rows - 1));

        if (this.world[x][y] == 0) {
            return { x: x, y: y };
        }

        // Prefer the walkable tile on the SAME vertical side as the player so
        // exiting rooms/anterooms targets the interior side of the door, not the corridor.
        let playerRow = this.player ? Math.round((this.player.y + 8) / 16) : y + 1;
        let dirOrder = playerRow <= y ? [-1, 1] : [1, -1];
        for (const dir of dirOrder) {
            for (let dy = 1; dy <= 5; dy++) {
                let ny = y + dir * dy;
                if (ny >= 0 && ny < rows && this.world[x][ny] == 0) {
                    return { x: x, y: ny };
                }
            }
        }

        // Fallback BFS around clicked tile
        let visited = new Set([x + "," + y]);
        let queue = [{ x: x, y: y, dist: 0 }];
        const dirs = playerRow <= y
            ? [[0, -1], [1, 0], [-1, 0], [0, 1]]
            : [[0, 1], [1, 0], [-1, 0], [0, -1]];
        while (queue.length > 0) {
            let curr = queue.shift();
            if (curr.dist > 6) continue;
            for (const [dx, dy] of dirs) {
                let nx = curr.x + dx;
                let ny = curr.y + dy;
                let key = nx + "," + ny;
                if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && !visited.has(key)) {
                    if (this.world[nx][ny] == 0) {
                        return { x: nx, y: ny };
                    }
                    visited.add(key);
                    queue.push({ x: nx, y: ny, dist: curr.dist + 1 });
                }
            }
        }
        return null;
    }

    ShowTapMarker(tileX, tileY, isItem) {
        let color = isItem ? 0x4abedf : 0xffffff;
        let marker = this.add.rectangle(tileX * 16 + 8, tileY * 16 + 8, 12, 12, color, 0.35)
            .setDepth(8).setOrigin(0.5);
        this.tweens.add({
            targets: marker,
            scale: 1.5,
            alpha: 0,
            duration: 300,
            onComplete: () => marker.destroy()
        });
    }

    PlayClickSound() {
        if (this.clickSound && (!ui || !ui.muted)) {
            this.clickSound.play();
        }
    }

    ManageInput(x, y) {
        if (x < 0 || x >= this.world.length || y < 0 || y >= this.world[0].length) {
            return;
        }

        let item = this.items[x][y];
        let target = this.FindNearestWalkableTile(x, y);
        if (!target) {
            return;
        }

        if (item != null) {
            this.PlayClickSound();
            if (item.name) {
                ui.ShowSelectedItem(item.name);
            }
        }

        this.ShowTapMarker(x, y, Boolean(item));
        this.player.FindWay(this.world, target.x, target.y, item);
    }

    CrossPatientDoor(door) {
        if (this.fading) return false;

        this.camera.fadeOut(350);
        this.fading = true;
        this.player.StopMoving();

        this.camera.once('camerafadeoutcomplete', () => {
            this.player.x = door.x + 24;
            if (door.goingIn) {
                currentRoom = door.room;
                this.player.y = door.y - 36;
                if (door.checkDoor) {
                    door.name = "Eixir de l'habitació " + (door.room.id + 1);
                    this.gameManager.CheckMistakesGoingIn(currentRoom.patient, this.player);
                } else {
                    door.name = "Eixir de l'avantsala " + (door.room.id + 1);
                }
            } else {
                this.player.y = door.y + 56;
                this.player.RemoveAllClothes();
                this.gameManager.ResetHands();

                if (door.checkDoor) {
                    door.name = "Entrar a l'habitació " + (door.room.id + 1);
                    if (this.player.carriesTrash && !this.player.firstBag) {
                        let p = door.room.patient;
                        let roomLabel = "Hab. " + (door.room.id + 1);
                        let proto = ISOLATION_PROTOCOLS[p.illnessType];
                        let needsDouble = proto ? proto.doubleBag : true;
                        let bagNote = !needsDouble
                            ? "Usar el poal de dins de l'habitació abans d'eixir (aquest aïllament només necessita 1 bossa)."
                            : "Usar el poal de dins de l'habitació (1a bossa) abans d'eixir.";
                        this.gameManager.AddMistake({
                            "mistake": "No has usat la primera bossa en eixir de l'habitació " + (door.room.id + 1),
                            "val": 1,
                            "category": "Residus",
                            "details": {
                                "context": roomLabel,
                                "illness": p.illness,
                                "isolation": illnessTypes[p.illnessType],
                                "done": "Has eixit de l'habitació portant brossa sense usar el poal interior.",
                                "expected": bagNote
                            }
                        });
                    }
                } else {
                    door.name = "Entrar a l'avantsala " + (door.room.id + 1);
                }
                currentRoom = null;
            }
            door.goingIn = !door.goingIn;
            ui.UpdateStatusHUD();

            this.camera.fadeIn(350);
            this.camera.once('camerafadeincomplete', () => {
                this.fading = false;
                if (door.checkDoor) {
                    this.CheckMistakes();
                }
            });
        });

        return true;
    }

    BlockTiles(x, y, w, h) {
        x = Math.floor(x / 16);
        y = Math.floor(y / 16);
        w = Math.floor(w / 16);
        h = Math.floor(h / 16);
        for (let i = x; i < x + w; i++) {
            for (let j = y; j < y + h; j++) {
                this.world[i][j] = 4;
            }
        }
    }

    EndGame() {
        if (this.gameEnded) return;
        this.gameEnded = true;
        this.pause = true;
        this.player.StopMoving();

        let dayReached = this.days;
        let treatedCount = this.actionsDone;

        if (this.fading) {
            this.camera.once('camerafadeincomplete', () => {
                this.fading = false;
                ui.ShowEnd(this.gameManager.mistakes, dayReached, treatedCount, this.gameManager.tooManyMistakes);
            });
        } else {
            ui.ShowEnd(this.gameManager.mistakes, dayReached, treatedCount, this.gameManager.tooManyMistakes);
        }
    }

    CompleteDay() {
        if (this.gameEnded) return;
        this.pause = true;
        this.player.StopMoving();
        let finishedDay = this.days;
        this.SaveBestDay(finishedDay);
        ui.UpdateWasteArrow(false);
        ui.ShowSelectedItem("");
        ui.ShowDayComplete(finishedDay, this.gameManager.mistakes.slice(), this.bestDay, () => {
            this.StartNextDay();
        });
    }

    StartNextDay() {
        this.days += 1;
        this.pause = false;
        ui.UpdateDay(this.days);
        this.Reset();
        ui.ShowSelectedItem("");
        ui.ShowRoomManager("Dia " + this.days + " - Prepara les habitacions");
    }

    NextDay() {
        this.CompleteDay();
    }

    CheckMistakes() {
        if (this.gameEnded) return;

        let fail = false;
        for (let i = 0; i < this.gameManager.mistakes.length; i++) {
            let m = this.gameManager.mistakes[i];
            if (m["val"] > 0) {
                fail = true;
                break;
            }
        }

        if (this.gameManager.mistakes.length > 10) {
            this.gameManager.tooManyMistakes = true;
            fail = true;
        }

        if (fail) {
            this.EndGame();
        }
    }
}
