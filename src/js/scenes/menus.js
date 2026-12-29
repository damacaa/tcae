class BaseMenuScene extends Phaser.Scene {
    constructor(key) {
        super(key);
    }

    create() {
        currentScene = this;
        this.EnableFullScreen();
        this.loading = false;

        if (ui) {
            ui.EnableMenuUI();
        }

        this.SetUp();
    }

    SetUp() { }

    update() { }

    LoadScene(key) {
        if (!this.loading) {
            this.loading = true;
            this.cameras.main.fadeOut(400);

            this.cameras.main.once('camerafadeoutcomplete', () => {
                this.loading = false;
                this.scene.start(key);
            });
        }
    }

    EnableFullScreen() {
        var FKey = this.input.keyboard.addKey('F');
        FKey.on('down', function () {
            if (this.scale.isFullscreen) {
                this.scale.stopFullscreen();
            } else {
                this.scale.startFullscreen();
            }
        }, this);
    }
}

class MainMenu extends BaseMenuScene {
    constructor() {
        super('mainMenu');
    }

    SetUp() {
        if (!this.scene.isActive('ui')) {
            this.scene.launch('ui');
        } else if (ui) {
            ui.EnableMenuUI();
        }

        this.add.rectangle(240, 135, 480, 270, backgroundColor).setDepth(0).setOrigin(0.5);

        // Decorative card
        this.add.rectangle(240, 135, 368, 224, 0x222244, 0.22).setDepth(1).setOrigin(0.5);

        this.add.text(240, 62, "TCAE", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '48px',
            color: textColor,
            align: 'center'
        }).setDepth(10).setOrigin(0.5).setResolution(1);

        this.add.text(240, 94, "Aïllaments hospitalaris", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: '#e8f7fc',
            align: 'center'
        }).setDepth(10).setOrigin(0.5).setResolution(1);

        this.add.text(240, 122, "Atén els 4 pacients seguint el protocol\nd'habitacions, mans, EPI i residus.", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: '#e8f7fc',
            align: 'center',
            lineSpacing: 4
        }).setDepth(10).setOrigin(0.5).setResolution(1);

        // Prominent Play button
        let playBtn = this.add.rectangle(240, 168, 148, 36, 0x222244, 0.94)
            .setDepth(9).setOrigin(0.5).setInteractive({ useHandCursor: true });
        this.start = this.add.text(240, 168, "JUGAR", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '32px',
            color: textColor,
            align: 'center'
        }).setDepth(10).setOrigin(0.5).setResolution(1);

        playBtn.on('pointerover', () => {
            if (!ui || !ui.activeModal) playBtn.setFillStyle(0x2f8f5b, 1);
        });
        playBtn.on('pointerout', () => {
            playBtn.setFillStyle(0x222244, 0.94);
        });
        playBtn.on('pointerdown', () => {
            if (ui && ui.activeModal) return;
            if (ui && ui.PlayClick) ui.PlayClick();
            this.LoadScene("game");
        });

        // Protocol reference button
        let protoBtn = this.add.rectangle(240, 206, 148, 26, 0x3b4d6b, 0.95)
            .setDepth(9).setOrigin(0.5).setInteractive({ useHandCursor: true });
        this.add.text(240, 206, "PROTOCOL", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: textColor,
            align: 'center'
        }).setDepth(10).setOrigin(0.5).setResolution(1);

        protoBtn.on('pointerover', () => {
            if (!ui || !ui.activeModal) protoBtn.setFillStyle(0x4f6790, 1);
        });
        protoBtn.on('pointerout', () => {
            protoBtn.setFillStyle(0x3b4d6b, 0.95);
        });
        protoBtn.on('pointerdown', () => {
            if (ui && ui.activeModal) return;
            if (ui && ui.PlayClick) ui.PlayClick();
            if (ui) ui.ShowProtocolReference(0);
        });

        this.add.text(240, 234, "F: pantalla completa", {
            fontFamily: 'BetterPixelsAcce',
            fontSize: '16px',
            color: '#dff3fa',
            align: 'center'
        }).setDepth(10).setOrigin(0.5).setResolution(1);

        this.cameras.main.fadeIn(400);
    }
}
