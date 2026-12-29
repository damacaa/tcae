class Room {
    constructor(scene, x, y, patientInfo, id) {
        this.scene = scene;
        this.x = x;
        this.y = y;
        this.id = id;
        this.items = [];
        this.configBadges = [];
        this.configuredPressure = null;
        this.configuredAnteroom = null;

        let proto = ISOLATION_PROTOCOLS[patientInfo.illnessType];
        this.protocol = proto;
        this.hasAnteroom = proto ? proto.hasAnteroom : false;
        this.pressure = proto ? proto.pressure : NO_PRESSURE;

        this.patient = new Patient(scene, this.x + 5, 98, patientInfo);
        this.patient.room = this;
        this.items.push(this.patient);

        if (this.hasAnteroom) {
            this.SetUpRoom2(patientInfo);
        } else {
            this.SetUpRoom1(patientInfo);
        }

        // Diegetic pressure vent sprite centered directly above the door (shows actual room pressure)
        this.pressureVent = null;
        this.CreatePressureVent();
        this.treatedBadge = null;
    }

    ClearPressureVent() {
        if (this.pressureVent && this.pressureVent.destroy) {
            this.pressureVent.destroy();
        }
        this.pressureVent = null;
        for (let obj of this.configBadges) {
            if (obj && obj.destroy) obj.destroy();
        }
        this.configBadges = [];
    }

    CreatePressureVent() {
        this.ClearPressureVent();

        if (!this.scene.textures.exists('pressureVents')) return;

        let animKey = 'vent_off';
        if (this.pressure === POS_PRESSURE) animKey = 'vent_pos';
        else if (this.pressure === NEG_PRESSURE) animKey = 'vent_neg';

        // Left of the corridor door, near the top of the corridor wall (clears table at y=288)
        this.pressureVent = this.scene.add.sprite(this.x + 47, 258, 'pressureVents', 8)
            .setOrigin(0.5, 0)
            .setDepth(4);
        this.pressureVent.play(animKey);
        this.configBadges = [this.pressureVent];
        this.items.push(this.pressureVent);
    }

    CreateSharedElements() {
        this.bed = this.scene.AddItem(this.x, 80, "bed");
        this.bed.room = this;
        this.bed.Interact = function () {
            this.room.TakeCareOfPatient();
        };
        this.bed.name = "Pacient (Hab. " + (this.id + 1) + ")";
        this.items.push(this.bed);

        this.paper = this.scene.AddItem(this.x + 96, 272, "paper");
        this.paper.room = this;
        this.paper.Interact = function () {
            ui.ShowPatientInfo(this.room.patient);
        };
        this.paper.name = "Informe (Hab. " + (this.id + 1) + ")";
        this.items.push(this.paper);
    }

    SetUpRoom1(patientInfo) {
        this.CreateSharedElements();

        this.door = this.scene.AddItem(this.x + 64, 256, "door1");
        this.door.room = this;
        this.door.goingIn = true;
        this.door.checkDoor = true;
        this.door.isOuterAnteroom = false;
        this.door.Interact = function () {
            this.room.scene.CrossPatientDoor(this);
        };
        this.door.name = "Entrar a l'habitació " + (this.id + 1);
        this.items.push(this.door);

        this.table = this.scene.AddItem(this.x, 288, "table");
        this.table.room = this;
        this.table.Interact = function () {
            ui.ShowClothes();
        };
        this.table.name = "Vestir-se (EPI)";
        this.items.push(this.table);

        this.trashOutside = this.scene.AddItem(this.x + 96, 288, "trash");
        this.trashOutside.room = this;
        this.trashOutside.Interact = function () {
            this.room.UseSecondBag();
        };
        this.trashOutside.name = "Poal de fem (2a bossa)";
        this.items.push(this.trashOutside);

        this.trashInside = this.scene.AddItem(this.x + 96, 216, "trash");
        this.trashInside.room = this;
        this.trashInside.Interact = function () {
            this.room.UseFirstBag();
        };
        this.trashInside.name = "Poal de fem (1a bossa)";
        this.items.push(this.trashInside);
    }

    SetUpRoom2(patientInfo) {
        this.CreateSharedElements();

        let needsDoubleBag = this.protocol ? this.protocol.doubleBag : true;

        this.outerDoor = this.scene.AddItem(this.x + 64, 256, "door1");
        this.outerDoor.room = this;
        this.outerDoor.goingIn = true;
        this.outerDoor.checkDoor = false;
        this.outerDoor.isOuterAnteroom = true;
        this.outerDoor.Interact = function () {
            this.room.scene.CrossPatientDoor(this);
        };
        this.outerDoor.name = "Entrar a l'avantsala " + (this.id + 1);
        this.items.push(this.outerDoor);

        for (let i = 0; i < 7; i++) {
            this.items.push(this.scene.AddItem(this.x + (16 * i), 144, "wall", false));
        }

        this.innerDoor = this.scene.AddItem(this.x + 64, 160, "door1");
        this.innerDoor.room = this;
        this.innerDoor.goingIn = true;
        this.innerDoor.checkDoor = true;
        this.innerDoor.isOuterAnteroom = false;
        this.innerDoor.Interact = function () {
            this.room.scene.CrossPatientDoor(this);
        };
        this.innerDoor.name = "Entrar a l'habitació " + (this.id + 1);
        this.items.push(this.innerDoor);

        this.table = this.scene.AddItem(this.x, 192, "table");
        this.table.room = this;
        this.table.Interact = function () {
            ui.ShowClothes();
        };
        this.table.name = "Vestir-se (EPI)";
        this.items.push(this.table);

        // Single-bag isolations (e.g. Protector) do not have a second bin in the anteroom
        if (needsDoubleBag) {
            this.trashOutside = this.scene.AddItem(this.x + 96, 192, "trash");
            this.trashOutside.room = this;
            this.trashOutside.Interact = function () {
                this.room.UseSecondBag();
            };
            this.trashOutside.name = "Poal de fem (2a bossa)";
            this.items.push(this.trashOutside);
        }

        this.trashInside = this.scene.AddItem(this.x + 96, 120, "trash");
        this.trashInside.room = this;
        this.trashInside.Interact = function () {
            this.room.UseFirstBag();
        };
        this.trashInside.name = needsDoubleBag ? "Poal de fem (1a bossa)" : "Poal de fem";
        this.items.push(this.trashInside);
    }

    UseFirstBag() {
        let player = currentScene.player;
        if (!player.carriesTrash) {
            ui.ShowMessage("No portes brossa. Atén primer el pacient.", "info");
            return;
        }
        if (player.firstBag) {
            ui.ShowMessage("Ja has posat la primera bossa", "info");
            return;
        }
        player.firstBag = true;
        ui.UpdateStatusHUD();
        let needsDoubleBag = this.protocol ? this.protocol.doubleBag : true;
        if (!needsDoubleBag) {
            ui.ShowMessage("Bossa llesta! Porta-la al contenidor.", "success");
        } else {
            ui.ShowMessage("1a bossa llesta! Ara usa el poal de fora.", "success");
        }
    }

    UseSecondBag() {
        let player = currentScene.player;
        if (!player.carriesTrash) {
            ui.ShowMessage("No portes brossa", "info");
            return;
        }
        if (!player.firstBag) {
            player.secondBag = true;
            ui.UpdateStatusHUD();
            ui.ShowMessage("Avís: no havies usat la primera bossa!", "warning");
            return;
        }
        if (player.secondBag) {
            ui.ShowMessage("Ja has posat la segona bossa", "info");
            return;
        }
        player.secondBag = true;
        ui.UpdateStatusHUD();
        ui.ShowMessage("2a bossa llesta! Porta-la al contenidor.", "success");
    }

    ChangePressure() {
        this.pressure++;
        if (this.pressure > 2) {
            this.pressure = 0;
        }
    }

    Destroy() {
        this.ClearPressureVent();
        for (let i = 0; i < this.items.length; i++) {
            if (this.items[i] && this.items[i].destroy) {
                this.items[i].destroy();
            }
        }
        this.items = [];
    }

    MarkTreated() {
        if (this.treatedBadge) return;
        let bg = this.scene.add.rectangle(this.x + 24, 70, 40, 16, 0x2f8f5b, 0.95)
            .setDepth(6).setOrigin(0.5);
        let txt = this.scene.add.text(this.x + 24, 70, "ATÉS", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: '#ffffff',
            align: 'center'
        }).setDepth(7).setOrigin(0.5).setResolution(1);
        this.treatedBadge = bg;
        this.items.push(bg);
        this.items.push(txt);
        this.bed.name = "Pacient (Atés)";
    }

    TakeCareOfPatient() {
        if (this.patient.takenCareOf) {
            ui.ShowMessage("Aquest pacient ja ha sigut atés", "info");
            return;
        }
        if (currentScene.player.carriesTrash) {
            ui.ShowMessage("Primer tira la brossa que portes!", "warning");
            return;
        }

        currentScene.player.CarryTrash(this.patient.illnessType, this.patient);
        currentScene.actionsDone++;
        this.patient.takenCareOf = true;
        this.MarkTreated();

        let needsDoubleBag = this.protocol ? this.protocol.doubleBag : true;
        if (!needsDoubleBag) {
            ui.ShowMessage("Pacient atés! Usa el poal de dins i porta la brossa.", "success");
        } else {
            ui.ShowMessage("Pacient atés! Usa el poal de dins (1a bossa).", "success");
        }
        ui.UpdateStatusHUD();
    }
}
