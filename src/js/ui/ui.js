let ui;
let textColor = '#ffffff';
let darkTextColor = '#222244';
let backgroundColor = 0x4abedf;
let darkBackgroundColor = 0x556181;
let panelDark = 0x222244;
let white = 0xfffff0;
let dangerColor = 0xb83b4a;
let warningColor = 0xc98a22;
let successColor = 0x2f8f5b;

class UI extends Phaser.Scene {
    constructor() {
        super('ui');

        this.playing = false;
        this.pause = false;
        this.muted = false;
        this.showingMessage = false;
        this.activeModal = null;
        this.mobile = mobileAndTabletCheck();
    }

    create() {
        this.input.addPointer(3);
        ui = this;
        this.camera = this.cameras.main;

        // Container group for in-game HUD
        this.gameHUD = [];

        // Top HUD bar background
        this.hudBar = this.add.rectangle(240, 12, 480, 24, panelDark, 0.88)
            .setDepth(14).setScrollFactor(0).setOrigin(0.5);
        this.gameHUD.push(this.hudBar);

        // Trash status pill (shown when carrying trash)
        this.trashPillBg = this.add.rectangle(6, 12, 116, 18, warningColor, 0.95)
            .setDepth(15).setScrollFactor(0).setOrigin(0, 0.5);
        this.trashPillText = this.add.text(64, 12, "Brossa: falta 1a", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: textColor,
            align: 'center'
        }).setDepth(16).setScrollFactor(0).setOrigin(0.5).setResolution(1);
        this.trashPillBg.visible = false;
        this.trashPillText.visible = false;

        // Right HUD controls: Day + Mute + Restart
        this.dayCount = this.add.text(352, 12, "Dia: 1", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: textColor,
            align: 'right'
        }).setDepth(16).setScrollFactor(0).setOrigin(1, 0.5).setResolution(1);
        this.gameHUD.push(this.dayCount);

        this.muteBtn = this.CreateHUDButton(384, 12, 54, 18, "So: SÍ", () => {
            this.ToggleMute();
        });
        this.restartBtn = this.CreateHUDButton(445, 12, 62, 18, "Reiniciar", () => {
            this.ShowRestartConfirm();
        });
        this.gameHUD.push(this.muteBtn.bg, this.muteBtn.label, this.restartBtn.bg, this.restartBtn.label);

        // Bottom label pill for hovered / last-tapped item
        this.selectedBg = this.add.rectangle(240, 255, 120, 22, panelDark, 0.9)
            .setDepth(14).setScrollFactor(0).setOrigin(0.5);
        this.selectedBg.visible = false;
        this.text = this.add.text(240, 255, "", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: textColor,
            align: 'center'
        }).setDepth(15).setOrigin(0.5).setScrollFactor(0).setResolution(1);

        // Trash bag icon bottom-left
        this.trashIcon = this.add.sprite(8, 264, 'trashBag')
            .setDepth(15).setScrollFactor(0).setOrigin(0, 1);
        this.trashIcon.visible = false;

        // Off-screen RESIDUS directional indicator (anchored right edge, clickable)
        this.wasteArrowBg = this.add.rectangle(472, 135, 84, 26, warningColor, 0.95)
            .setDepth(13).setScrollFactor(0).setOrigin(1, 0.5)
            .setInteractive({ useHandCursor: true });
        this.wasteArrowText = this.add.text(430, 135, "RESIDUS >", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: textColor,
            align: 'center'
        }).setDepth(14).setScrollFactor(0).setOrigin(0.5).setResolution(1);
        this.wasteArrowBg.on('pointerover', () => this.wasteArrowBg.setFillStyle(0xe09f2d, 1));
        this.wasteArrowBg.on('pointerout', () => this.wasteArrowBg.setFillStyle(warningColor, 0.95));
        this.wasteArrowBg.on('pointerdown', (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            if (currentScene && currentScene.WalkToWasteRoom) {
                currentScene.WalkToWasteRoom();
            }
        });
        this.wasteArrowBg.visible = false;
        this.wasteArrowText.visible = false;
        this.wasteArrowTween = this.tweens.add({
            targets: [this.wasteArrowBg, this.wasteArrowText],
            x: '-=4',
            duration: 550,
            ease: 'Sine.InOut',
            yoyo: true,
            repeat: -1
        });
        this.wasteArrowTween.pause();

        // Optional toast area holder
        this.toastElements = [];
        this.modalElements = [];

        // Initialize music only once
        if (!this.music) {
            this.music = this.sound.add('music', { loop: true, volume: 0.45 });
            if (!this.muted) {
                this.music.play();
            }
        }
        this.clickSfx = this.sound.add('clickSound', { loop: false });

        this.HideGameUI();
    }

    CreateHUDButton(x, y, w, h, labelText, onClick) {
        let bg = this.add.rectangle(x, y, w, h, 0x3b4d6b, 1)
            .setDepth(15).setScrollFactor(0).setOrigin(0.5)
            .setInteractive({ useHandCursor: true });
        bg.on('pointerdown', (pointer, lx, ly, event) => {
            if (event) event.stopPropagation();
            this.PlayClick();
            onClick();
        });
        bg.on('pointerover', () => bg.setFillStyle(0x4f6790, 1));
        bg.on('pointerout', () => bg.setFillStyle(0x3b4d6b, 1));

        let label = this.add.text(x, y, labelText, {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: textColor,
            align: 'center'
        }).setDepth(16).setScrollFactor(0).setOrigin(0.5).setResolution(1);

        return { bg, label };
    }

    CreateButton(x, y, w, h, labelText, fillColor, onClick, fontSize = 16, depth = 12) {
        let bg = this.add.rectangle(x, y, w, h, fillColor, 1)
            .setDepth(depth).setScrollFactor(0).setOrigin(0.5)
            .setInteractive({ useHandCursor: true });
        bg.on('pointerdown', (pointer, lx, ly, event) => {
            if (event) event.stopPropagation();
            this.PlayClick();
            onClick();
        });
        let label = this.add.text(x, y, labelText, {
            fontFamily: 'BetterPixelsAcce',
            fontSize: fontSize + 'px',
            color: textColor,
            align: 'center'
        }).setDepth(depth + 1).setScrollFactor(0).setOrigin(0.5).setResolution(1);

        return { bg, label };
    }

    PlayClick() {
        if (!this.muted && this.clickSfx) {
            this.clickSfx.play();
        }
    }

    ToggleMute() {
        this.muted = !this.muted;
        if (this.music) {
            this.music.setMute(this.muted);
        }
        this.muteBtn.label.text = this.muted ? "So: NO" : "So: SÍ";
    }

    ClearModal() {
        this.ClearEndWheel();
        if (this.activeModal === 'clothes') {
            this.HideClothes(true);
        } else if (this.activeModal === 'sink') {
            this.HideSink(true);
        } else if (this.activeModal === 'patientInfo') {
            this.HidePatientInfo(true);
        } else if (this.activeModal === 'roomManager' || this.activeModal === 'end' || this.activeModal === 'roomFeedback' || this.activeModal === 'restartConfirm' || this.activeModal === 'protocol') {
            this.DestroyModalElements();
        }
        this.activeModal = null;
        this.endState = null;
    }

    ClearEndWheel() {
        if (this.endWheelHandler) {
            this.input.off('wheel', this.endWheelHandler);
            this.endWheelHandler = null;
        }
    }

    DestroyModalElements() {
        if (this.modalElements) {
            for (let el of this.modalElements) {
                if (el && el.destroy) el.destroy();
            }
        }
        this.modalElements = [];
    }

    TrackModal(...els) {
        for (let el of els) {
            if (el) this.modalElements.push(el);
        }
    }

    UpdateDay(day) {
        this.dayCount.text = "Dia: " + day;
    }

    UpdateStatusHUD() {
        if (!currentScene || !currentScene.gameManager || !currentScene.player) return;

        let player = currentScene.player;

        if (this.playing && player.carriesTrash) {
            this.trashPillBg.visible = true;
            this.trashPillText.visible = true;
            this.trashIcon.visible = true;

            let tp = player.trashPatient;
            let proto = tp ? ISOLATION_PROTOCOLS[tp.illnessType] : null;
            let needsDoubleBag = proto ? proto.doubleBag : (player.trashId != 1);

            if (!needsDoubleBag) {
                if (player.firstBag) {
                    this.trashPillBg.setFillStyle(successColor, 0.95);
                    this.trashPillText.text = "Brossa: llesta (T" + player.trashId + ")";
                } else {
                    this.trashPillBg.setFillStyle(warningColor, 0.95);
                    this.trashPillText.text = "Brossa: falta bossa";
                }
            } else {
                if (player.secondBag) {
                    this.trashPillBg.setFillStyle(successColor, 0.95);
                    this.trashPillText.text = "Brossa: 2a llesta";
                } else if (player.firstBag) {
                    this.trashPillBg.setFillStyle(0x2f6fa3, 0.95);
                    this.trashPillText.text = "Brossa: falta 2a";
                } else {
                    this.trashPillBg.setFillStyle(warningColor, 0.95);
                    this.trashPillText.text = "Brossa: falta 1a";
                }
            }
        } else {
            this.trashPillBg.visible = false;
            this.trashPillText.visible = false;
            this.trashIcon.visible = false;
        }
    }

    EnableGameUI() {
        this.playing = true;
        this.ClearModal();
        for (let el of this.gameHUD) {
            el.visible = true;
        }
        this.UpdateStatusHUD();
    }

    UpdateWasteArrow(shouldShow) {
        if (!this.wasteArrowBg || !this.wasteArrowText) return;
        let show = Boolean(shouldShow) && this.playing && !this.activeModal;
        this.wasteArrowBg.visible = show;
        this.wasteArrowText.visible = show;
        if (this.wasteArrowTween) {
            if (show && this.wasteArrowTween.isPaused()) {
                this.wasteArrowTween.resume();
            } else if (!show && !this.wasteArrowTween.isPaused()) {
                this.wasteArrowTween.pause();
                this.wasteArrowBg.x = 472;
                this.wasteArrowText.x = 430;
            }
        }
    }

    HideGameUI() {
        this.playing = false;
        for (let el of this.gameHUD) {
            el.visible = false;
        }
        this.trashPillBg.visible = false;
        this.trashPillText.visible = false;
        this.trashIcon.visible = false;
        this.UpdateWasteArrow(false);
        this.ShowSelectedItem("");
    }

    EnableMenuUI() {
        this.ClearModal();
        this.HideGameUI();
        this.ClearToasts();
    }

    EnableTrashIcon() {
        if (this.playing) {
            this.trashIcon.visible = true;
        }
    }

    DisableTrashIcon() {
        this.trashIcon.visible = false;
        this.trashPillBg.visible = false;
        this.trashPillText.visible = false;
    }

    ShowSelectedItem(name) {
        if (!name || !name.trim() || !this.playing) {
            this.text.text = "";
            this.selectedBg.visible = false;
            return;
        }
        this.text.text = name;
        let boxW = Math.min(440, Math.max(96, this.text.width + 24));
        this.selectedBg.setSize(boxW, 22);
        this.selectedBg.setOrigin(0.5);
        this.selectedBg.setPosition(240, 255);
        this.selectedBg.visible = true;
    }

    // ---------- Restart confirmation ----------
    ShowRestartConfirm() {
        if (this.activeModal === 'end' || this.activeModal === 'restartConfirm') return;
        if (this.activeModal) return;

        currentScene.pause = true;
        this.activeModal = 'restartConfirm';

        let overlay = this.add.rectangle(240, 135, 480, 270, 0x000000, 0.45)
            .setDepth(20).setScrollFactor(0).setOrigin(0.5).setInteractive();
        overlay.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });

        let box = this.add.rectangle(240, 135, 250, 110, panelDark, 0.96)
            .setDepth(21).setScrollFactor(0).setOrigin(0.5);

        let title = this.add.text(240, 110, "Vols reiniciar la partida?", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: textColor,
            align: 'center'
        }).setDepth(22).setScrollFactor(0).setOrigin(0.5).setResolution(1);

        let yesBtn = this.CreateButton(188, 158, 86, 28, "Sí", dangerColor, () => {
            this.DestroyModalElements();
            this.activeModal = null;
            currentScene.scene.restart();
        }, 16, 22);

        let noBtn = this.CreateButton(292, 158, 86, 28, "No", darkBackgroundColor, () => {
            this.DestroyModalElements();
            this.activeModal = null;
            currentScene.pause = false;
        }, 16, 22);

        this.TrackModal(overlay, box, title, yesBtn.bg, yesBtn.label, noBtn.bg, noBtn.label);
    }

    // ---------- Patient Info Modal ----------
    ShowPatientInfo(patient) {
        if (currentScene.pause || this.activeModal) return;

        currentScene.pause = true;
        this.ShowSelectedItem("");
        this.activeModal = 'patientInfo';

        let overlay = this.add.rectangle(240, 135, 480, 270, 0x000000, 0.4)
            .setDepth(17).setScrollFactor(0).setOrigin(0.5).setInteractive();
        overlay.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });

        let bg = this.add.rectangle(240, 135, 240, 185, white, 1)
            .setDepth(18).setScrollFactor(0).setOrigin(0.5);

        let roomLabel = patient.room ? "Hab. " + (patient.room.id + 1) : "Habitació";
        let headerBg = this.add.rectangle(224, 62, 174, 22, panelDark, 1)
            .setDepth(19).setScrollFactor(0).setOrigin(0.5);
        let header = this.PrintText("Informe - " + roomLabel, 16, 146, 62, textColor);
        header.setOrigin(0, 0.5).setDepth(20);

        let statusStr = patient.takenCareOf ? "Atés" : "Pendent";
        let statusColor = patient.takenCareOf ? '#2f8f5b' : '#b83b4a';

        let illnessLabel = this.PrintText("Patologia:", 16, 136, 92, '#556181');
        illnessLabel.setOrigin(0, 0).setDepth(19);
        let illness = this.PrintTextWrap(patient.illness, 16, 136, 112, darkTextColor, 205);
        illness.setOrigin(0, 0).setDepth(19);

        let typeLabel = this.PrintText("Tipus d'aïllament:", 16, 136, 148, '#556181');
        typeLabel.setOrigin(0, 0).setDepth(19);
        let typeText = this.PrintText(illnessTypes[patient.illnessType], 16, 136, 168, darkTextColor);
        typeText.setOrigin(0, 0).setDepth(19);

        let statusText = this.PrintText("Estat: " + statusStr, 16, 136, 198, statusColor);
        statusText.setOrigin(0, 0).setDepth(19);

        let closeBg = this.add.rectangle(344, 62, 24, 24, panelDark, 1)
            .setDepth(19).setScrollFactor(0).setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', (p, lx, ly, e) => {
                if (e) e.stopPropagation();
                this.PlayClick();
                this.HidePatientInfo();
            });
        closeBg.on('pointerover', () => closeBg.setFillStyle(dangerColor, 1));
        closeBg.on('pointerout', () => closeBg.setFillStyle(panelDark, 1));

        let close = this.add.sprite(344, 62, 'close')
            .setDepth(20).setScrollFactor(0).setScale(1.0);

        this.TrackModal(overlay, bg, headerBg, header, illnessLabel, illness, typeLabel, typeText, statusText, closeBg, close);
    }

    HidePatientInfo(skipUnpause = false) {
        this.DestroyModalElements();
        this.activeModal = null;
        if (!skipUnpause && currentScene) {
            currentScene.pause = false;
        }
    }

    // ---------- End Game Summary Modal ----------
    ShowEnd(mistakes, dayReached = 1, treatedCount = 0, tooManyMistakes = false) {
        this.ClearModal();
        this.ClearToasts();
        this.HideGameUI();
        this.activeModal = 'end';

        // Build ordered display list (critical first so player sees why the run ended)
        let ordered = [];
        if (tooManyMistakes) {
            ordered.push({
                "mistake": "Has superat el màxim de 10 errors permesos.",
                "val": 1,
                "category": "Límit",
                "details": {
                    "context": "Protocol general",
                    "illness": null,
                    "isolation": null,
                    "done": "Has acumulat " + mistakes.length + " errors en la mateixa jornada.",
                    "expected": "El màxim permés són 10 errors. Revisa els avisos i errors crítics d'aquesta llista."
                }
            });
        }
        let critical = mistakes.filter(m => m["val"] > 0);
        let minor = mistakes.filter(m => m["val"] == 0);
        ordered = ordered.concat(critical, minor);

        this.endState = {
            mode: 'gameOver',
            ordered: ordered,
            dayReached: dayReached,
            treatedCount: treatedCount,
            totalMistakes: mistakes.length,
            bestDay: currentScene && currentScene.bestDay ? currentScene.bestDay : 0,
            onContinue: null,
            scrollY: 0
        };

        this.RenderEndList();
    }

    ShowDayComplete(finishedDay, warnings, bestDay, onContinue) {
        this.ClearModal();
        this.ClearToasts();
        this.UpdateWasteArrow(false);
        this.ShowSelectedItem("");
        this.activeModal = 'end';

        this.endState = {
            mode: 'dayComplete',
            ordered: warnings || [],
            dayReached: finishedDay,
            treatedCount: MAX_PATIENTS,
            totalMistakes: warnings ? warnings.length : 0,
            bestDay: bestDay || finishedDay,
            onContinue: onContinue,
            scrollY: 0
        };

        this.RenderEndList();
    }

    ShowProtocolReference(activeId = 0) {
        this.ClearEndWheel();
        this.DestroyModalElements();
        this.activeModal = 'protocol';

        activeId = Math.max(0, Math.min(illnessTypes.length - 1, activeId));
        let proto = ISOLATION_PROTOCOLS[activeId];
        let diseases = DISEASE_LISTS[activeId] || [];

        let overlay = this.add.rectangle(240, 135, 480, 270, 0x161b2a, 0.9)
            .setDepth(17).setScrollFactor(0).setOrigin(0.5).setInteractive();
        overlay.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });

        let box = this.add.rectangle(240, 135, 456, 252, panelDark, 1)
            .setDepth(18).setScrollFactor(0).setOrigin(0.5);

        let title = this.add.text(240, 24, "GUIA DE PROTOCOLS", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: '#7cd6f5',
            align: 'center'
        }).setDepth(19).setScrollFactor(0).setOrigin(0.5).setResolution(1);

        // Tab strip driven straight from illnessTypes
        const tabWidths = [64, 74, 82, 60, 100];
        const tabGap = 6;
        const totalTabW = tabWidths.reduce((a, b) => a + b, 0) + tabGap * (tabWidths.length - 1);
        let tabX = Math.round(240 - totalTabW / 2);

        let tabItems = [];
        for (let i = 0; i < illnessTypes.length; i++) {
            let tw = tabWidths[i];
            let cx = tabX + Math.round(tw / 2);
            let isActive = i === activeId;
            let tBg = this.add.rectangle(cx, 48, tw, 22, isActive ? 0x2f6fa3 : 0x2b3656, 1)
                .setDepth(19).setScrollFactor(0).setOrigin(0.5)
                .setInteractive({ useHandCursor: true });
            let tLbl = this.add.text(cx, 48, illnessTypes[i], {
                fontFamily: 'BetterPixelsAcce',
                fontSize: '16px',
                color: isActive ? textColor : '#c7d5e8',
                align: 'center'
            }).setDepth(20).setScrollFactor(0).setOrigin(0.5).setResolution(1);

            let tabIdx = i;
            if (!isActive) {
                tBg.on('pointerover', () => tBg.setFillStyle(0x3b4d6b, 1));
                tBg.on('pointerout', () => tBg.setFillStyle(0x2b3656, 1));
            }
            tBg.on('pointerdown', (p, lx, ly, e) => {
                if (e) e.stopPropagation();
                this.PlayClick();
                if (tabIdx !== activeId) {
                    this.ShowProtocolReference(tabIdx);
                }
            });

            tabItems.push(tBg, tLbl);
            tabX += tw + tabGap;
        }

        // Content panel driven 100% by ISOLATION_PROTOCOLS + DISEASE_LISTS
        const bodyLeft = 24;
        const bodyTop = 64;
        const bodyWidth = 432;
        const bodyHeight = 152;
        const textX = 36;
        const wrapW = 384;

        let bodyBg = this.add.rectangle(bodyLeft + Math.round(bodyWidth / 2), bodyTop + Math.round(bodyHeight / 2), bodyWidth, bodyHeight, 0x151a2e, 1)
            .setDepth(19).setScrollFactor(0).setOrigin(0.5);

        let soapText = FormatSoapNeeded(activeId);
        soapText = soapText.charAt(0).toUpperCase() + soapText.slice(1) + " (abans de vestir-se)";
        let roomText = PRESSURE_LABELS[proto.pressure] + " - " + (proto.hasAnteroom ? "Amb avantsala" : "Sense avantsala");
        let wasteText = "Tipus " + proto.container + " - " + (proto.doubleBag ? "Doble bossa" : "1 bossa");
        if (proto.container == 1) {
            wasteText += " (no infecciosos)";
        } else {
            wasteText += " (infecciosos)";
        }

        let rows = [
            { label: "Habitació: ", val: roomText, color: '#7cd6f5' },
            { label: "Mans: ", val: soapText, color: '#7fe0aa' },
            { label: "EPI: ", val: FormatRequiredPPE(activeId), color: '#ffd27a' },
            { label: "Residus: ", val: wasteText, color: '#ffadb6' },
            { label: "Ordre: ", val: proto.orderLabel, color: '#d8c4ff' },
            { label: "Exemples: ", val: diseases.join(", "), color: '#9fb0c8' }
        ];

        let bodyItems = [];
        let cursorY = bodyTop + 10;
        for (let r of rows) {
            let lineObj = this.add.text(textX, cursorY, r.label + r.val, {
                fontFamily: 'BetterPixelsAcce',
                fontSize: '16px',
                color: r.color,
                align: 'left',
                wordWrap: { width: wrapW, useAdvancedWrap: true },
                lineSpacing: 2
            }).setDepth(20).setScrollFactor(0).setOrigin(0, 0).setResolution(1);
            bodyItems.push({ obj: lineObj, baseY: cursorY });
            cursorY += Math.ceil(lineObj.height) + 6;
        }

        let contentHeight = cursorY - (bodyTop + 10);
        let maxScroll = Math.max(0, contentHeight - (bodyHeight - 14));
        let scrollY = 0;

        let maskShape = this.make.graphics().setScrollFactor(0);
        maskShape.fillStyle(0xffffff);
        maskShape.fillRect(bodyLeft, bodyTop, bodyWidth, bodyHeight);
        let mask = maskShape.createGeometryMask();

        for (let bi of bodyItems) {
            bi.obj.setMask(mask);
            this.TrackModal(bi.obj);
        }

        const updateScroll = (delta) => {
            scrollY = Math.round(Math.max(0, Math.min(maxScroll, scrollY + delta)));
            for (let bi of bodyItems) {
                bi.obj.y = bi.baseY - scrollY;
            }
        };

        let scrollItems = [];
        if (maxScroll > 0) {
            let upBtn = this.CreateButton(440, 96, 24, 26, "^", 0x3b4d6b, () => updateScroll(-24), 16, 21);
            let downBtn = this.CreateButton(440, 184, 24, 26, "v", 0x3b4d6b, () => updateScroll(24), 16, 21);
            scrollItems.push(upBtn.bg, upBtn.label, downBtn.bg, downBtn.label);
        }

        this.endWheelHandler = (pointer, currentlyOver, dx, dy) => {
            if (this.activeModal === 'protocol' && maxScroll > 0) {
                updateScroll(dy * 0.4);
            }
        };
        this.input.on('wheel', this.endWheelHandler);

        let closeBtn = this.CreateButton(240, 238, 136, 26, "Tancar", darkBackgroundColor, () => {
            this.ClearModal();
        }, 16, 21);

        this.TrackModal(
            overlay, box, title, bodyBg, maskShape,
            closeBtn.bg, closeBtn.label,
            ...tabItems, ...scrollItems
        );
    }

    RenderEndList() {
        this.ClearEndWheel();
        this.DestroyModalElements();
        this.activeModal = 'end';

        let st = this.endState;
        if (!st) return;

        let isDayComplete = st.mode === 'dayComplete';

        let overlay = this.add.rectangle(240, 135, 480, 270, 0x161b2a, 0.92)
            .setDepth(17).setScrollFactor(0).setOrigin(0.5).setInteractive();
        overlay.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });

        let box = this.add.rectangle(240, 135, 456, 252, panelDark, 1)
            .setDepth(18).setScrollFactor(0).setOrigin(0.5);

        let titleStr = isDayComplete ? ("DIA " + st.dayReached + " COMPLETAT!") : "FI DE LA PARTIDA";
        let titleColor = isDayComplete ? '#7fe0aa' : '#ff9aa6';
        let title = this.add.text(240, 26, titleStr, {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '32px',
            color: titleColor,
            align: 'center'
        }).setDepth(19).setScrollFactor(0).setOrigin(0.5).setResolution(1);

        let statsText;
        if (isDayComplete) {
            let warnWord = st.totalMistakes === 1 ? "avís" : "avisos";
            statsText = "Atesos: " + st.treatedCount + "/" + MAX_PATIENTS + "  -  " + st.totalMistakes + " " + warnWord + "  -  Rècord: Dia " + st.bestDay;
        } else {
            let recPart = st.bestDay > 0 ? "  -  Rècord: Dia " + st.bestDay : "";
            statsText = "Dia: " + st.dayReached + "  -  Atesos: " + st.treatedCount + "/" + MAX_PATIENTS + "  -  Errors: " + st.totalMistakes + recPart;
        }
        let stats = this.add.text(240, 48, statsText, {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: '#d8e4f0',
            align: 'center'
        }).setDepth(19).setScrollFactor(0).setOrigin(0.5).setResolution(1);

        let hintText = st.ordered.length > 0
            ? (isDayComplete ? "Toca un avís per a veure'n l'explicació" : "Toca un error per a veure'n l'explicació")
            : (isDayComplete ? "Jornada perfecta! Cap error ni avís." : "No hi ha errors registrats.");
        let hint = this.add.text(240, 66, hintText, {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: isDayComplete && st.ordered.length === 0 ? '#7fe0aa' : '#9fb0c8',
            align: 'center'
        }).setDepth(19).setScrollFactor(0).setOrigin(0.5).setResolution(1);

        // Scrollable clickable list viewport
        const listLeft = 22;
        const listTop = 78;
        const listWidth = 406;
        const listHeight = 132;
        const rowLeft = 28;
        const rowWidth = 394;
        const rowGap = 4;

        let listBg = this.add.rectangle(listLeft + Math.round(listWidth / 2), listTop + Math.round(listHeight / 2), listWidth, listHeight, 0x151a2e, 1)
            .setDepth(19).setScrollFactor(0).setOrigin(0.5);

        let perfectMsg = null;
        if (isDayComplete && st.ordered.length === 0) {
            perfectMsg = this.add.text(listLeft + Math.round(listWidth / 2), listTop + Math.round(listHeight / 2), "Bona faena!\nTots els pacients atesos\nsense cap error ni avís.", {
                fontFamily: 'BetterPixelsAcce',
                fontSize: '16px',
                color: '#7fe0aa',
                align: 'center',
                lineSpacing: 4
            }).setDepth(20).setScrollFactor(0).setOrigin(0.5).setResolution(1);
            this.TrackModal(perfectMsg);
        }

        let maskShape = this.make.graphics().setScrollFactor(0);
        maskShape.fillStyle(0xffffff);
        maskShape.fillRect(listLeft, listTop, listWidth, listHeight);
        let mask = maskShape.createGeometryMask();

        let rowEntries = [];
        let cursorY = listTop + 6;

        for (let i = 0; i < st.ordered.length; i++) {
            let m = st.ordered[i];
            let isCritical = m["val"] > 0;
            let prefix = isCritical ? "[CRÍTIC] " : "[AVÍS] ";
            let barColor = isCritical ? dangerColor : warningColor;

            let rowText = this.add.text(rowLeft + 10, cursorY + 4, prefix + m["mistake"], {
                fontFamily: 'BetterPixelsAcce',
                fontSize: '16px',
                color: textColor,
                align: 'left',
                wordWrap: { width: rowWidth - 34, useAdvancedWrap: true },
                lineSpacing: 2
            }).setDepth(21).setScrollFactor(0).setOrigin(0, 0).setResolution(1);

            let rowHeight = Math.max(24, Math.ceil(rowText.height) + 8);
            let rowCenterY = cursorY + Math.round(rowHeight / 2);

            let rowBg = this.add.rectangle(rowLeft, cursorY, rowWidth, rowHeight, 0x222c4a, 1)
                .setDepth(20).setScrollFactor(0).setOrigin(0, 0)
                .setInteractive({ useHandCursor: true });

            let rowBar = this.add.rectangle(rowLeft, cursorY, 4, rowHeight, barColor, 1)
                .setDepth(21).setScrollFactor(0).setOrigin(0, 0);

            let chevron = this.add.text(rowLeft + rowWidth - 8, rowCenterY, ">", {
                fontFamily: 'BetterPixelsAcce',
                fontSize: '16px',
                color: '#9fb0c8',
                align: 'right'
            }).setDepth(21).setScrollFactor(0).setOrigin(1, 0.5).setResolution(1);

            rowText.y = cursorY + Math.round((rowHeight - rowText.height) / 2);

            rowBg.setMask(mask);
            rowBar.setMask(mask);
            rowText.setMask(mask);
            chevron.setMask(mask);

            let idx = i;
            rowBg.on('pointerover', () => rowBg.setFillStyle(0x2f3e66, 1));
            rowBg.on('pointerout', () => rowBg.setFillStyle(0x222c4a, 1));
            rowBg.on('pointerdown', (pointer, lx, ly, e) => {
                if (e) e.stopPropagation();
                if (pointer.y < listTop || pointer.y > listTop + listHeight) return;
                this.PlayClick();
                this.RenderMistakeDetail(idx);
            });

            rowEntries.push({
                bg: rowBg,
                bar: rowBar,
                text: rowText,
                chevron: chevron,
                baseBgY: cursorY,
                baseTextY: rowText.y,
                baseChevronY: rowCenterY
            });
            this.TrackModal(rowBg, rowBar, rowText, chevron);

            cursorY += rowHeight + rowGap;
        }

        let contentHeight = cursorY - (listTop + 6);
        let maxScroll = Math.max(0, contentHeight - (listHeight - 10));
        let scrollY = Math.max(0, Math.min(maxScroll, st.scrollY || 0));

        const applyScroll = () => {
            let sy = Math.round(scrollY);
            st.scrollY = sy;
            for (let entry of rowEntries) {
                entry.bg.y = entry.baseBgY - sy;
                entry.bar.y = entry.baseBgY - sy;
                entry.text.y = entry.baseTextY - sy;
                entry.chevron.y = entry.baseChevronY - sy;
            }
        };
        applyScroll();

        const updateScroll = (delta) => {
            scrollY = Math.max(0, Math.min(maxScroll, scrollY + delta));
            applyScroll();
        };

        let scrollItems = [];
        if (maxScroll > 0) {
            let upBtn = this.CreateButton(446, 108, 24, 28, "^", 0x3b4d6b, () => updateScroll(-32), 16, 21);
            let downBtn = this.CreateButton(446, 180, 24, 28, "v", 0x3b4d6b, () => updateScroll(32), 16, 21);
            scrollItems.push(upBtn.bg, upBtn.label, downBtn.bg, downBtn.label);
        }

        this.endWheelHandler = (pointer, currentlyOver, dx, dy) => {
            if (this.activeModal === 'end' && maxScroll > 0) {
                updateScroll(dy * 0.4);
            }
        };
        this.input.on('wheel', this.endWheelHandler);

        let primaryLabel = isDayComplete ? ("Dia " + (st.dayReached + 1)) : "Tornar a jugar";
        let primaryAction = isDayComplete
            ? () => {
                let fn = st.onContinue;
                this.ClearModal();
                if (fn) fn();
            }
            : () => {
                this.ClearModal();
                currentScene.scene.restart();
            };

        let retryBtn = this.CreateButton(166, 236, 152, 28, primaryLabel, successColor, primaryAction, 16, 21);

        let menuBtn = this.CreateButton(324, 236, 118, 28, "Menú", darkBackgroundColor, () => {
            this.ClearModal();
            currentScene.LoadScene("mainMenu");
        }, 16, 21);

        this.TrackModal(
            overlay, box, title, stats, hint, listBg, maskShape,
            retryBtn.bg, retryBtn.label, menuBtn.bg, menuBtn.label,
            ...scrollItems
        );
    }

    RenderMistakeDetail(index) {
        this.ClearEndWheel();
        this.DestroyModalElements();
        this.activeModal = 'end';

        let st = this.endState;
        if (!st || !st.ordered || st.ordered.length === 0) return;
        let total = st.ordered.length;
        index = Math.max(0, Math.min(total - 1, index));

        let m = st.ordered[index];
        let isCritical = m["val"] > 0;
        let details = m["details"] || {
            "context": m["category"] || "Protocol general",
            "illness": null,
            "isolation": null,
            "done": m["mistake"],
            "expected": "Revisa el protocol corresponent."
        };

        let overlay = this.add.rectangle(240, 135, 480, 270, 0x161b2a, 0.92)
            .setDepth(17).setScrollFactor(0).setOrigin(0.5).setInteractive();
        overlay.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });

        let box = this.add.rectangle(240, 135, 456, 252, panelDark, 1)
            .setDepth(18).setScrollFactor(0).setOrigin(0.5);

        // Top header: severity badge + counter + room/context tag
        let badgeBg = this.add.rectangle(24, 28, 66, 20, isCritical ? dangerColor : warningColor, 1)
            .setDepth(19).setScrollFactor(0).setOrigin(0, 0.5);
        let badgeText = this.add.text(57, 28, isCritical ? "CRÍTIC" : "AVÍS", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: textColor,
            align: 'center'
        }).setDepth(20).setScrollFactor(0).setOrigin(0.5).setResolution(1);

        let counterText = this.add.text(100, 28, "Error " + (index + 1) + "/" + total, {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: '#d8e4f0',
            align: 'left'
        }).setDepth(19).setScrollFactor(0).setOrigin(0, 0.5).setResolution(1);

        let contextText = this.add.text(456, 28, details["context"] || "", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: '#9fb0c8',
            align: 'right'
        }).setDepth(19).setScrollFactor(0).setOrigin(1, 0.5).setResolution(1);

        // Body panel
        const bodyLeft = 24;
        const bodyTop = 46;
        const bodyWidth = 432;
        const bodyHeight = 166;
        const textX = 36;
        const wrapW = 384;

        let bodyBg = this.add.rectangle(bodyLeft + Math.round(bodyWidth / 2), bodyTop + Math.round(bodyHeight / 2), bodyWidth, bodyHeight, 0x151a2e, 1)
            .setDepth(19).setScrollFactor(0).setOrigin(0.5);

        let bodyItems = [];
        let cursorY = bodyTop + 10;

        const addLineBlock = (label, value, labelColor, valueColor = textColor) => {
            let lbl = this.add.text(textX, cursorY, label, {
                fontFamily: 'BetterPixelsAcce',
                fontSize: '16px',
                color: labelColor,
                align: 'left'
            }).setDepth(20).setScrollFactor(0).setOrigin(0, 0).setResolution(1);
            bodyItems.push({ obj: lbl, baseY: cursorY });
            cursorY += Math.ceil(lbl.height) + 2;

            let val = this.add.text(textX, cursorY, value, {
                fontFamily: 'BetterPixelsAcce',
                fontSize: '16px',
                color: valueColor,
                align: 'left',
                wordWrap: { width: wrapW, useAdvancedWrap: true },
                lineSpacing: 2
            }).setDepth(20).setScrollFactor(0).setOrigin(0, 0).setResolution(1);
            bodyItems.push({ obj: val, baseY: cursorY });
            cursorY += Math.ceil(val.height) + 10;
        };

        if (details["illness"]) {
            let illText = details["illness"] + "  (" + details["isolation"] + ")";
            addLineBlock("Malaltia i aïllament necessari:", illText, '#7cd6f5', textColor);
        } else {
            addLineBlock("Àmbit:", details["context"] || "Protocol general", '#7cd6f5', textColor);
        }

        addLineBlock("Què has fet:", details["done"] || m["mistake"], '#ff9aa6', textColor);
        addLineBlock("Què calia fer:", details["expected"] || "Revisa el protocol.", '#7fe0aa', textColor);

        let contentHeight = cursorY - (bodyTop + 10);
        let maxScroll = Math.max(0, contentHeight - (bodyHeight - 16));
        let scrollY = 0;

        let maskShape = this.make.graphics().setScrollFactor(0);
        maskShape.fillStyle(0xffffff);
        maskShape.fillRect(bodyLeft, bodyTop, bodyWidth, bodyHeight);
        let mask = maskShape.createGeometryMask();

        for (let bi of bodyItems) {
            bi.obj.setMask(mask);
            this.TrackModal(bi.obj);
        }

        const updateScroll = (delta) => {
            scrollY = Math.round(Math.max(0, Math.min(maxScroll, scrollY + delta)));
            for (let bi of bodyItems) {
                bi.obj.y = bi.baseY - scrollY;
            }
        };

        let scrollItems = [];
        if (maxScroll > 0) {
            let upBtn = this.CreateButton(440, 82, 24, 26, "^", 0x3b4d6b, () => updateScroll(-28), 16, 21);
            let downBtn = this.CreateButton(440, 178, 24, 26, "v", 0x3b4d6b, () => updateScroll(28), 16, 21);
            scrollItems.push(upBtn.bg, upBtn.label, downBtn.bg, downBtn.label);
        }

        this.endWheelHandler = (pointer, currentlyOver, dx, dy) => {
            if (this.activeModal === 'end' && maxScroll > 0) {
                updateScroll(dy * 0.4);
            }
        };
        this.input.on('wheel', this.endWheelHandler);

        // Navigation buttons
        let navItems = [];
        if (index > 0) {
            let prevBtn = this.CreateButton(88, 236, 120, 28, "< Anterior", 0x3b4d6b, () => {
                this.RenderMistakeDetail(index - 1);
            }, 16, 21);
            navItems.push(prevBtn.bg, prevBtn.label);
        } else {
            let pBg = this.add.rectangle(88, 236, 120, 28, 0x262d42, 1)
                .setDepth(21).setScrollFactor(0).setOrigin(0.5);
            let pLbl = this.add.text(88, 236, "< Anterior", {
                fontFamily: 'BetterPixelsAcce',
                fontSize: '16px',
                color: '#5f6c88',
                align: 'center'
            }).setDepth(22).setScrollFactor(0).setOrigin(0.5).setResolution(1);
            navItems.push(pBg, pLbl);
        }

        let backBtn = this.CreateButton(240, 236, 116, 28, "Tornar", darkBackgroundColor, () => {
            this.RenderEndList();
        }, 16, 21);
        navItems.push(backBtn.bg, backBtn.label);

        if (index < total - 1) {
            let nextBtn = this.CreateButton(392, 236, 120, 28, "Següent >", 0x3b4d6b, () => {
                this.RenderMistakeDetail(index + 1);
            }, 16, 21);
            navItems.push(nextBtn.bg, nextBtn.label);
        } else {
            let nBg = this.add.rectangle(392, 236, 120, 28, 0x262d42, 1)
                .setDepth(21).setScrollFactor(0).setOrigin(0.5);
            let nLbl = this.add.text(392, 236, "Següent >", {
                fontFamily: 'BetterPixelsAcce',
                fontSize: '16px',
                color: '#5f6c88',
                align: 'center'
            }).setDepth(22).setScrollFactor(0).setOrigin(0.5).setResolution(1);
            navItems.push(nBg, nLbl);
        }

        this.TrackModal(
            overlay, box, badgeBg, badgeText, counterText, contextText, bodyBg, maskShape,
            ...scrollItems, ...navItems
        );
    }

    // ---------- Clothes / PPE Modal ----------
    AddRemoveButton(id, name) {
        if (this.removeButtons[id]) return;

        let x = 8;
        let y = 62 + (24 * id);

        let button = this.add.rectangle(x, y, 92, 20, darkBackgroundColor)
            .setOrigin(0, 0).setDepth(19).setScrollFactor(0)
            .setInteractive({ useHandCursor: true });

        button.on('pointerdown', (pointer, localX, localY, event) => {
            if (event) event.stopPropagation();
            this.PlayClick();
            currentScene.player.Remove(id);
            if (this.clothes[id]) {
                this.clothes[id].visible = true;
                this.clothes[id].label.visible = true;
                this.clothes[id].labelBg.visible = true;
            }
            if (button.text) button.text.destroy();
            if (button.close) button.close.destroy();
            button.destroy();
            this.removeButtons[id] = null;
            this.UpdateRemoveAllButton();
        }).on('pointerover', () => {
            button.setFillStyle(dangerColor, 1);
        }).on('pointerout', () => {
            button.setFillStyle(darkBackgroundColor, 1);
        });

        button.text = this.add.text(x + 5, y + 10, name, {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: textColor,
            align: 'left'
        }).setDepth(20).setOrigin(0, 0.5).setScrollFactor(0).setResolution(1);

        button.close = this.add.text(x + 86, y + 10, "x", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: '#ffd0d6',
            align: 'right'
        }).setDepth(20).setOrigin(1, 0.5).setScrollFactor(0).setResolution(1);

        this.removeButtons[id] = button;
        this.UpdateRemoveAllButton();
    }

    UpdateRemoveAllButton() {
        if (!this.removeAllBtn) return;
        let hasAny = currentScene && currentScene.player && currentScene.player.WearsAnyClothes();
        this.removeAllBtn.bg.visible = hasAny;
        this.removeAllBtn.label.visible = hasAny;
        if (this.clothesEmptyHint) {
            this.clothesEmptyHint.visible = !hasAny;
        }
    }

    AddPieceToTable(x, y, key, id, name, labelY = null) {
        let isWorn = currentScene.player.Wears(id);
        let ly = labelY !== null ? labelY : y + 32;

        let putOnAction = (pointer, localX, localY, event) => {
            if (event) event.stopPropagation();
            if (currentScene.player.PutOn(id)) {
                this.PlayClick();
                this.AddRemoveButton(id, name);
                p.visible = false;
                p.label.visible = false;
                p.labelBg.visible = false;
            }
        };

        let p = this.add.sprite(x, y, key)
            .setDepth(19).setScrollFactor(0).setScale(1.75)
            .setInteractive({ useHandCursor: true });

        p.label = this.add.text(x, ly, name, {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: textColor,
            align: 'center'
        }).setDepth(21).setScrollFactor(0).setOrigin(0.5).setResolution(1);

        let pillW = Math.max(46, p.label.width + 10);
        p.labelBg = this.add.rectangle(x, ly, pillW, 18, panelDark, 0.92)
            .setDepth(20).setScrollFactor(0).setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        p.name = name;
        p.visible = !isWorn;
        p.label.visible = !isWorn;
        p.labelBg.visible = !isWorn;

        p.on('pointerdown', putOnAction);
        p.labelBg.on('pointerdown', putOnAction);
        p.on('pointerover', () => {
            if (p.visible) {
                p.setScale(1.9);
            }
        });
        p.on('pointerout', () => {
            p.setScale(1.75);
        });

        this.clothes[id] = p;
        if (isWorn) {
            this.AddRemoveButton(id, name);
        }
    }

    ShowClothes() {
        if (currentScene.pause || this.activeModal) return;

        currentScene.pause = true;
        this.ShowSelectedItem("");
        this.activeModal = 'clothes';

        let overlay = this.add.rectangle(240, 135, 480, 270, 0x000000, 0.5)
            .setDepth(17).setScrollFactor(0).setOrigin(0.5).setInteractive();
        overlay.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });

        this.background = this.add.sprite(290, 138, 'tableB')
            .setDepth(18).setOrigin(0.5, 0.5).setScrollFactor(0).setScale(1.52);

        let titleBg = this.add.rectangle(290, 42, 166, 22, panelDark, 0.94)
            .setDepth(19).setScrollFactor(0).setOrigin(0.5);
        let title = this.add.text(290, 42, "Tria l'equipació (EPI)", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: textColor,
            align: 'center'
        }).setDepth(20).setScrollFactor(0).setOrigin(0.5).setResolution(1);

        // Left sidebar for currently equipped items
        let sideBg = this.add.rectangle(54, 146, 102, 214, panelDark, 0.78)
            .setDepth(18).setScrollFactor(0).setOrigin(0.5);

        let sideHeader = this.add.text(54, 48, "Posat:", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: textColor,
            align: 'center'
        }).setDepth(19).setScrollFactor(0).setOrigin(0.5).setResolution(1);

        let emptyHint = this.add.text(54, 80, "(res)", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: '#9fb0c8',
            align: 'center'
        }).setDepth(19).setScrollFactor(0).setOrigin(0.5).setResolution(1);

        let closeBg = this.add.rectangle(456, 42, 24, 24, panelDark, 0.95)
            .setDepth(20).setScrollFactor(0).setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', (p, lx, ly, e) => {
                if (e) e.stopPropagation();
                this.PlayClick();
                this.HideClothes();
            });
        closeBg.on('pointerover', () => closeBg.setFillStyle(dangerColor, 1));
        closeBg.on('pointerout', () => closeBg.setFillStyle(panelDark, 0.95));

        this.close = this.add.sprite(456, 42, 'close')
            .setDepth(21).setScrollFactor(0).setScale(1.0);

        this.clothes = new Array(6);
        this.removeButtons = new Array(6);
        this.clothesEmptyHint = emptyHint;

        this.removeAllBtn = this.CreateButton(54, 232, 92, 22, "Llevar-ho tot", dangerColor, () => {
            currentScene.player.RemoveAllClothes();
            for (let i = 0; i < this.clothes.length; i++) {
                if (this.clothes[i]) {
                    this.clothes[i].visible = true;
                    this.clothes[i].label.visible = true;
                    this.clothes[i].labelBg.visible = true;
                }
                if (this.removeButtons[i]) {
                    if (this.removeButtons[i].text) this.removeButtons[i].text.destroy();
                    if (this.removeButtons[i].close) this.removeButtons[i].close.destroy();
                    this.removeButtons[i].destroy();
                    this.removeButtons[i] = null;
                }
            }
            this.UpdateRemoveAllButton();
        }, 16, 19);

        this.AddPieceToTable(178, 92, 'GuantesB', ID_GUANTES, 'Guants', 124);
        this.AddPieceToTable(252, 92, 'GorroB', ID_GORRO, 'Barret', 124);
        this.AddPieceToTable(326, 92, 'MascarillaB', ID_MASCARILLA, 'Mascareta', 124);
        this.AddPieceToTable(402, 92, 'GafasB', ID_GAFAS, 'Ulleres', 124);
        this.AddPieceToTable(222, 168, 'CalzasB', ID_CALZAS, 'Calces', 206);
        this.AddPieceToTable(358, 168, 'BataB', ID_BATA, 'Bata', 206);

        this.UpdateRemoveAllButton();

        this.clothesExtras = [overlay, titleBg, title, sideBg, sideHeader, emptyHint, closeBg];
    }

    HideClothes(skipUnpause = false) {
        if (this.clothes) {
            for (let i = 0; i < this.clothes.length; i++) {
                if (this.clothes[i]) {
                    if (this.clothes[i].label) this.clothes[i].label.destroy();
                    if (this.clothes[i].labelBg) this.clothes[i].labelBg.destroy();
                    this.clothes[i].destroy();
                }
            }
        }
        if (this.removeButtons) {
            for (let i = 0; i < this.removeButtons.length; i++) {
                if (this.removeButtons[i]) {
                    if (this.removeButtons[i].text) this.removeButtons[i].text.destroy();
                    if (this.removeButtons[i].close) this.removeButtons[i].close.destroy();
                    this.removeButtons[i].destroy();
                }
            }
        }
        if (this.removeAllBtn) {
            this.removeAllBtn.bg.destroy();
            this.removeAllBtn.label.destroy();
            this.removeAllBtn = null;
        }
        if (this.background) this.background.destroy();
        if (this.close) this.close.destroy();
        if (this.clothesExtras) {
            for (let el of this.clothesExtras) {
                if (el && el.destroy) el.destroy();
            }
            this.clothesExtras = [];
        }
        this.clothesEmptyHint = null;

        this.activeModal = null;
        if (!skipUnpause && currentScene) {
            currentScene.pause = false;
        }
    }

    // ---------- Sink Modal ----------
    ShowSink() {
        if (currentScene.pause || this.activeModal) return;

        currentScene.pause = true;
        this.ShowSelectedItem("");
        this.activeModal = 'sink';

        let overlay = this.add.rectangle(240, 135, 480, 270, 0x000000, 0.5)
            .setDepth(17).setScrollFactor(0).setOrigin(0.5).setInteractive();
        overlay.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });

        // Frame SinkBig (240x135) cleanly inside 480x270; back counter ledge sits at y=101..111
        this.background = this.add.sprite(240, 148, 'sinkB')
            .setDepth(18).setOrigin(0.5, 0.5).setScrollFactor(0).setScale(1.65);

        let titleBg = this.add.rectangle(240, 32, 248, 22, panelDark, 0.94)
            .setDepth(19).setScrollFactor(0).setOrigin(0.5);
        let title = this.add.text(240, 32, "Tria el sabó per a llavar-te les mans", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: textColor,
            align: 'center'
        }).setDepth(20).setScrollFactor(0).setOrigin(0.5).setResolution(1);

        const washAction = (isAntiseptic) => (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            this.PlayClick();
            currentScene.gameManager.WashHands(isAntiseptic, currentScene.player.WearsAnyClothes());
            this.HideSink();
            currentScene.CheckMistakes();
        };

        // Antiseptic soap — resting on the flat left counter ledge (x=148, bottom y=111)
        this.soap2 = this.add.sprite(148, 111, 'soapA')
            .setDepth(19).setScale(1.7).setScrollFactor(0).setOrigin(0.5, 1)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', washAction(true));
        this.soap2.name = "Sabó antisèptic";
        this.soap2.on('pointerover', () => {
            this.soap2.setScale(1.85);
        });
        this.soap2.on('pointerout', () => {
            this.soap2.setScale(1.7);
        });
        let soap2LabelBg = this.add.rectangle(148, 168, 114, 22, successColor, 0.95)
            .setDepth(19).setScrollFactor(0).setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', washAction(true));
        let soap2Label = this.add.text(148, 168, "Sabó antisèptic", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: textColor,
            align: 'center'
        }).setDepth(20).setScrollFactor(0).setOrigin(0.5).setResolution(1);

        // Normal soap — resting on the flat right counter ledge (x=344, bottom y=111)
        this.soap = this.add.sprite(344, 111, 'soap')
            .setDepth(19).setScale(1.7).setScrollFactor(0).setOrigin(0.5, 1)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', washAction(false));
        this.soap.name = "Sabó normal";
        this.soap.on('pointerover', () => {
            this.soap.setScale(1.85);
        });
        this.soap.on('pointerout', () => {
            this.soap.setScale(1.7);
        });
        let soapLabelBg = this.add.rectangle(344, 168, 98, 22, panelDark, 0.95)
            .setDepth(19).setScrollFactor(0).setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', washAction(false));
        let soapLabel = this.add.text(344, 168, "Sabó normal", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: textColor,
            align: 'center'
        }).setDepth(20).setScrollFactor(0).setOrigin(0.5).setResolution(1);

        let closeBg = this.add.rectangle(434, 32, 24, 24, panelDark, 0.95)
            .setDepth(20).setScrollFactor(0).setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', (p, lx, ly, e) => {
                if (e) e.stopPropagation();
                this.PlayClick();
                this.HideSink();
            });
        closeBg.on('pointerover', () => closeBg.setFillStyle(dangerColor, 1));
        closeBg.on('pointerout', () => closeBg.setFillStyle(panelDark, 0.95));

        this.close = this.add.sprite(434, 32, 'close')
            .setDepth(21).setScrollFactor(0).setScale(1.0);

        this.sinkExtras = [overlay, titleBg, title, soapLabelBg, soapLabel, soap2LabelBg, soap2Label, closeBg];
    }

    HideSink(skipUnpause = false) {
        if (this.soap) this.soap.destroy();
        if (this.soap2) this.soap2.destroy();
        if (this.background) this.background.destroy();
        if (this.close) this.close.destroy();
        if (this.sinkExtras) {
            for (let el of this.sinkExtras) {
                if (el && el.destroy) el.destroy();
            }
            this.sinkExtras = [];
        }
        this.activeModal = null;
        if (!skipUnpause && currentScene) {
            currentScene.pause = false;
        }
    }

    // ---------- Room Manager Modal ----------
    ShowRoomManager(headerOverride = null) {
        this.ClearModal();
        currentScene.pause = true;
        this.activeModal = 'roomManager';

        let bg = this.add.rectangle(240, 135, 480, 270, backgroundColor, 1)
            .setDepth(17).setScrollFactor(0).setOrigin(0.5).setInteractive();
        bg.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });

        let titleText = headerOverride ? headerOverride : "Dia " + currentScene.days + " - Prepara les habitacions";
        let title = this.add.text(240, 13, titleText, {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: textColor,
            align: 'center'
        }).setDepth(18).setScrollFactor(0).setOrigin(0.5).setResolution(1);

        let subtitle = this.add.text(240, 30, "Tria la pressió i el tipus d'habitació per a cada pacient", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: '#e6f7fc',
            align: 'center'
        }).setDepth(18).setScrollFactor(0).setOrigin(0.5).setResolution(1);

        this.TrackModal(bg, title, subtitle);

        let colP = this.add.text(274, 49, "Pressió", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: '#dff3fa',
            align: 'center'
        }).setDepth(18).setScrollFactor(0).setOrigin(0.5).setResolution(1);
        let colR = this.add.text(402, 49, "Habitació", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: '#dff3fa',
            align: 'center'
        }).setDepth(18).setScrollFactor(0).setOrigin(0.5).setResolution(1);
        this.TrackModal(colP, colR);

        this.pressures = [0, 0, 0, 0];
        this.roomTypes = [false, false, false, false];

        const pressureColors = [0x556181, 0x2f8f5b, 0xb83b4a];
        const pressureTexts = ["Sense pressió", "Positiva", "Negativa"];

        for (let i = 0; i < currentScene.rooms.length; i++) {
            let rowY = 77 + (38 * i);

            let rowBg = this.add.rectangle(240, rowY, 456, 34, panelDark, 0.25)
                .setDepth(18).setScrollFactor(0).setOrigin(0.5);

            let roomTag = this.add.text(22, rowY, "H" + (i + 1), {
                fontFamily: 'BetterPixelsAcce',
                fontSize: '16px',
                color: textColor,
                align: 'center'
            }).setDepth(19).setScrollFactor(0).setOrigin(0.5).setResolution(1);

            let patient = currentScene.rooms[i].patient;
            let patientSprite = this.add.sprite(50, rowY, "pacientes")
                .setDepth(19).setScrollFactor(0).setScale(2.2).setFrame(patient.frame.name);
            patientSprite.angle = 90;

            let patientText = this.add.text(72, rowY, patient.illness, {
                fontFamily: 'BetterPixelsAcce',
                fontSize: '16px',
                color: textColor,
                align: 'left',
                wordWrap: { width: 138, useAdvancedWrap: true }
            }).setDepth(19).setOrigin(0, 0.5).setScrollFactor(0).setResolution(1);

            // Pressure toggle pill
            let pBtnBg = this.add.rectangle(274, rowY, 122, 26, pressureColors[0], 1)
                .setDepth(19).setScrollFactor(0).setOrigin(0.5)
                .setInteractive({ useHandCursor: true });
            let pBtnText = this.add.text(274, rowY, "Pressió: " + pressureTexts[0], {
                fontFamily: 'BetterPixelsAcce',
                fontSize: '16px',
                color: textColor,
                align: 'center'
            }).setDepth(20).setScrollFactor(0).setOrigin(0.5).setResolution(1);

            pBtnBg.id = i;
            pBtnBg.pressure = NO_PRESSURE;
            pBtnBg.on('pointerdown', (p, lx, ly, e) => {
                if (e) e.stopPropagation();
                this.PlayClick();
                pBtnBg.pressure = (pBtnBg.pressure + 1) % 3;
                pBtnBg.setFillStyle(pressureColors[pBtnBg.pressure], 1);
                pBtnText.text = pressureTexts[pBtnBg.pressure];
                this.pressures[pBtnBg.id] = pBtnBg.pressure;
            });
            pBtnText.text = pressureTexts[0];

            // Anteroom toggle pill
            let rBtnBg = this.add.rectangle(402, rowY, 120, 26, 0x556181, 1)
                .setDepth(19).setScrollFactor(0).setOrigin(0.5)
                .setInteractive({ useHandCursor: true });
            let rBtnText = this.add.text(402, rowY, "Sense avantsala", {
                fontFamily: 'BetterPixelsAcce',
                fontSize: '16px',
                color: textColor,
                align: 'center'
            }).setDepth(20).setScrollFactor(0).setOrigin(0.5).setResolution(1);

            rBtnBg.id = i;
            rBtnBg.roomType = false;
            rBtnBg.on('pointerdown', (p, lx, ly, e) => {
                if (e) e.stopPropagation();
                this.PlayClick();
                rBtnBg.roomType = !rBtnBg.roomType;
                rBtnBg.setFillStyle(rBtnBg.roomType ? 0x2f6fa3 : 0x556181, 1);
                rBtnText.text = rBtnBg.roomType ? "Amb avantsala" : "Sense avantsala";
                this.roomTypes[rBtnBg.id] = rBtnBg.roomType;
            });

            this.TrackModal(rowBg, roomTag, patientSprite, patientText, pBtnBg, pBtnText, rBtnBg, rBtnText);
        }

        let confirmBtn = this.CreateButton(240, 244, 150, 30, "CONFIRMAR", panelDark, () => {
            this.HideRoomManager();
        }, 16, 19);
        this.TrackModal(confirmBtn.bg, confirmBtn.label);
    }

    HideRoomManager() {
        this.DestroyModalElements();
        this.activeModal = null;

        let feedback = currentScene.gameManager.CheckRoomMistakes(this.pressures, this.roomTypes);
        if (feedback.length > 0) {
            this.ShowRoomFeedback(feedback);
        } else {
            currentScene.pause = false;
            this.ShowMessage("Habitacions assignades correctament!", "success");
            currentScene.CheckMistakes();
        }
    }

    ShowRoomFeedback(feedback) {
        currentScene.pause = true;
        this.activeModal = 'roomFeedback';

        let overlay = this.add.rectangle(240, 135, 480, 270, 0x000000, 0.45)
            .setDepth(17).setScrollFactor(0).setOrigin(0.5).setInteractive();
        overlay.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });

        let box = this.add.rectangle(240, 135, 400, 190, panelDark, 0.96)
            .setDepth(18).setScrollFactor(0).setOrigin(0.5);

        let title = this.add.text(240, 58, "Avisos d'assignació d'habitacions", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: '#ffd27a',
            align: 'center'
        }).setDepth(19).setScrollFactor(0).setOrigin(0.5).setResolution(1);

        let body = this.add.text(56, 78, feedback.map(f => "- " + f).join("\n"), {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: textColor,
            align: 'left',
            wordWrap: { width: 368, useAdvancedWrap: true },
            lineSpacing: 3
        }).setDepth(19).setScrollFactor(0).setOrigin(0, 0).setResolution(1);

        let okBtn = this.CreateButton(240, 206, 120, 26, "Entés", warningColor, () => {
            this.DestroyModalElements();
            this.activeModal = null;
            currentScene.pause = false;
            currentScene.CheckMistakes();
        }, 16, 19);

        this.TrackModal(overlay, box, title, body, okBtn.bg, okBtn.label);
    }

    // ---------- Helpers ----------
    PrintText(text, size = 16, x = 0, y = 0, color = textColor) {
        return this.add.text(x, y, text, {
            fontFamily: 'BetterPixelsAcce',
            fontSize: size + 'px',
            color: color,
            align: 'left'
        }).setDepth(15).setOrigin(0.5, 0.5).setScrollFactor(0).setLineSpacing(4).setResolution(1);
    }

    PrintTextWrap(text, size = 16, x = 0, y = 0, color = textColor, wrap = 100) {
        return this.add.text(x, y, text, {
            fontFamily: 'BetterPixelsAcce',
            fontSize: size + 'px',
            color: color,
            align: 'left',
            wordWrap: { width: wrap, useAdvancedWrap: true }
        }).setDepth(15).setOrigin(0.5, 0.5).setScrollFactor(0).setLineSpacing(4).setResolution(1);
    }

    ClearToasts() {
        if (this.activeToastTween) {
            this.activeToastTween.stop();
            this.activeToastTween = null;
        }
        for (let el of this.toastElements) {
            if (el && el.destroy) el.destroy();
        }
        this.toastElements = [];
        this.showingMessage = false;
    }

    ShowMessage(message, type = "info") {
        let color = panelDark;
        if (type === "warning") color = warningColor;
        else if (type === "error") color = dangerColor;
        else if (type === "success") color = successColor;

        this.ClearToasts();

        let m = this.add.text(240, 44, message, {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: textColor,
            align: 'center',
            wordWrap: { width: 390, useAdvancedWrap: true }
        }).setDepth(25).setOrigin(0.5).setScrollFactor(0).setResolution(1);

        let bg = this.add.rectangle(240, 44, Math.min(420, m.width + 22), Math.max(22, m.height + 10), color, 0.94)
            .setDepth(24).setOrigin(0.5).setScrollFactor(0);

        m.alpha = 0;
        bg.alpha = 0;
        this.showingMessage = true;
        this.toastElements = [bg, m];

        this.activeToastTween = this.tweens.add({
            targets: [bg, m],
            alpha: 1,
            duration: 220,
            ease: 'Cubic.Out',
            hold: 2400,
            yoyo: true,
            onComplete: () => {
                bg.destroy();
                m.destroy();
                this.toastElements = this.toastElements.filter(el => el !== bg && el !== m);
                this.activeToastTween = null;
                this.showingMessage = false;
            }
        });
    }
}

//https://stackoverflow.com/questions/11381673/detecting-a-mobile-browser
window.mobileAndTabletCheck = function () {
    let check = false;
    (function (a) {
        if (/(android|bb\d+|meego).+mobile|avantgo|bada\/|blackberry|blazer|compal|elaine|fennec|hiptop|iemobile|ip(hone|od)|iris|kindle|lge |maemo|midp|mmp|mobile.+firefox|netfront|opera m(ob|in)i|palm( os)?|phone|p(ixi|re)\/|plucker|pocket|psp|series(4|6)0|symbian|treo|up\.(browser|link)|vodafone|wap|windows ce|xda|xiino|android|ipad|playbook|silk/i.test(a) || /1207|6310|6590|3gso|4thp|50[1-6]i|770s|802s|a wa|abac|ac(er|oo|s\-)|ai(ko|rn)|al(av|ca|co)|amoi|an(ex|ny|yw)|aptu|ar(ch|go)|as(te|us)|attw|au(di|\-m|r |s )|avan|be(ck|ll|nq)|bi(lb|rd)|bl(ac|az)|br(e|v)w|bumb|bw\-(n|u)|c55\/|capi|ccwa|cdm\-|cell|chtm|cldc|cmd\-|co(mp|nd)|craw|da(it|ll|ng)|dbte|dc\-s|devi|dica|dmob|do(c|p)o|ds(12|\-d)|el(49|ai)|em(l2|ul)|er(ic|k0)|esl8|ez([4-7]0|os|wa|ze)|fetc|fly(\-|_)|g1 u|g560|gene|gf\-5|g\-mo|go(\.w|od)|gr(ad|un)|haie|hcit|hd\-(m|p|t)|hei\-|hi(pt|ta)|hp( i|ip)|hs\-c|ht(c(\-| |_|a|g|p|s|t)|tp)|hu(aw|tc)|i\-(20|go|ma)|i230|iac( |\-|\/)|ibro|idea|ig01|ikom|im1k|inno|ipaq|iris|ja(t|v)a|jbro|jemu|jigs|kddi|keji|kgt( |\/)|klon|kpt |kwc\-|kyo(c|k)|le(no|xi)|lg( g|\/(k|l|u)|50|54|\-[a-w])|libw|lynx|m1\-w|m3ga|m50\/|ma(te|ui|xo)|mc(01|21|ca)|m\-cr|me(rc|ri)|mi(o8|oa|ts)|mmef|mo(01|02|bi|de|do|t(\-| |o|v)|zz)|mt(50|p1|v )|mwbp|mywa|n10[0-2]|n20[2-3]|n30(0|2)|n50(0|2|5)|n7(0(0|1)|10)|ne((c|m)\-|on|tf|wf|wg|wt)|nok(6|i)|nzph|o2im|op(ti|wv)|oran|owg1|p800|pan(a|d|t)|pdxg|pg(13|\-([1-8]|c))|phil|pire|pl(ay|uc)|pn\-2|po(ck|rt|se)|prox|psio|pt\-g|qa\-a|qc(07|12|21|32|60|\-[2-7]|i\-)|qtek|r380|r600|raks|rim9|ro(ve|zo)|s55\/|sa(ge|ma|mm|ms|ny|va)|sc(01|h\-|oo|p\-)|sdk\/|se(c(\-|0|1)|47|mc|nd|ri)|sgh\-|shar|sie(\-|m)|sk\-0|sl(45|id)|sm(al|ar|b3|it|t5)|so(ft|ny)|sp(01|h\-|v\-|v )|sy(01|mb)|t2(18|50)|t6(00|10|18)|ta(gt|lk)|tcl\-|tdg\-|tel(i|m)|tim\-|t\-mo|to(pl|sh)|ts(70|m\-|m3|m5)|tx\-9|up(\.b|g1|si)|utst|v400|v750|veri|vi(rg|te)|vk(40|5[0-3]|\-v)|vm40|voda|vulc|vx(52|53|60|61|70|80|81|83|85|98)|w3c(\-| )|webc|whit|wi(g |nc|nw)|wmlb|wonu|x700|yas\-|your|zeto|zte\-/i.test(a.substr(0, 4))) check = true;
    })(navigator.userAgent || navigator.vendor || window.opera);
    return check;
};
