const NO_PRESSURE = 0;
const POS_PRESSURE = 1;
const NEG_PRESSURE = 2;

const PRESSURE_LABELS = {
    0: "Sense pressió",
    1: "Positiva",
    2: "Negativa"
};

const PRESSURE_SHORT_LABELS = {
    0: "P0",
    1: "P+",
    2: "P-"
};

const PRESSURE_COLORS = {
    0: 0x556181,
    1: 0x2f8f5b,
    2: 0xb83b4a
};

const GARMENT_ARTICLES = ["la bata", "les calces", "les ulleres", "la mascareta", "el barret", "els guants"];
const GARMENT_NAMES = ["bata", "calces", "ulleres", "mascareta", "barret", "guants"];

let malaltiesEstrictes = ["Diftèria", "Pesta", "Virus de l'Ebola", "Varicel·la", "COVID-19", "Cremades extenses infectades"];
let malaltiesProtectores = ["Immunodeprimit", "Trasplantats", "Grans cremats", "Prematurs", "Leucèmies"];
let malaltiesRespiratories = ["TBC", "Pallola", "Pneumònia", "Rubèola", "Meningitis", "Parotiditis", "Tos ferina"];
let malaltiesEnteriques = ["Salmonel·losi", "Còlera", "Hepatitis A", "Disenteries", "GEA per E. coli"];
let malaltiesCutaneomucoses = ["Cremades infectades", "Gangrena gasosa", "Sarna", "Impetigen", "Ferides externes infectades"];
let illnessTypes = ["Estricte", "Protector", "Respiratori", "Entèric", "Cutaneomucós"];

const DISEASE_LISTS = [
    malaltiesEstrictes,
    malaltiesProtectores,
    malaltiesRespiratories,
    malaltiesEnteriques,
    malaltiesCutaneomucoses
];

// Single source of truth driving room setup, checks, waste disposal, explanations, and protocol guide
const ISOLATION_PROTOCOLS = {
    0: {
        checks: [true, true, false, true, true, true, true],
        pressure: NEG_PRESSURE,
        hasAnteroom: true,
        container: 3,
        doubleBag: true,
        orderGroup: "last",
        orderLabel: "Al final (junt amb cutaneomucós)"
    },
    1: {
        checks: [true, true, false, true, true, true, true],
        pressure: POS_PRESSURE,
        hasAnteroom: true,
        container: 1,
        doubleBag: false,
        orderGroup: "first",
        orderLabel: "Sempre primer"
    },
    2: {
        checks: [false, false, false, true, false, true, false],
        pressure: NEG_PRESSURE,
        hasAnteroom: false,
        container: 3,
        doubleBag: true,
        orderGroup: "middle",
        orderLabel: "Enmig (després de protector i abans d'estricte o cutaneomucós)"
    },
    3: {
        checks: [true, false, false, false, false, true, true],
        pressure: NO_PRESSURE,
        hasAnteroom: false,
        container: 3,
        doubleBag: true,
        orderGroup: "middle",
        orderLabel: "Enmig (després de protector i abans d'estricte o cutaneomucós)"
    },
    4: {
        checks: [true, false, false, true, false, true, true],
        pressure: NO_PRESSURE,
        hasAnteroom: false,
        container: 3,
        doubleBag: true,
        orderGroup: "last",
        orderLabel: "Al final (junt amb estricte)"
    }
};

function FormatRequiredPPE(illnessType) {
    let proto = ISOLATION_PROTOCOLS[illnessType];
    if (!proto) return "Cap";
    let items = [];
    for (let i = 0; i <= 5; i++) {
        if (proto.checks[i]) items.push(GARMENT_NAMES[i]);
    }
    return items.join(", ");
}

function FormatSoapNeeded(illnessType) {
    let proto = ISOLATION_PROTOCOLS[illnessType];
    return proto && proto.checks[6] ? "sabó antisèptic" : "sabó normal";
}

function FormatContainerExpected(trashId) {
    if (trashId == 1) {
        return "contenidor tipus 1 (residus assimilables a urbans, no infecciosos)";
    }
    return "contenidor tipus " + trashId + " (residus sanitaris específics / infecciosos)";
}


class PatientInfo {
    constructor(forcedType = null) {
        if (forcedType !== null && forcedType >= 0 && forcedType < illnessTypes.length) {
            this.illnessType = forcedType;
        } else {
            this.illnessType = Math.floor(Math.random() * illnessTypes.length);
        }

        let list = DISEASE_LISTS[this.illnessType] || [];
        this.illness = list.length > 0
            ? list[Math.floor(Math.random() * list.length)]
            : "";
    }
}

class Patient extends Phaser.GameObjects.Sprite {
    constructor(scene, x, y, info) {
        super(scene, x, y, 'pacientes');

        this.scene = scene;
        this.scene.add.existing(this);
        this.info = info;

        this.setDepth(2).setOrigin(0).setFrame(Math.floor(Math.random() * 4));

        this.illness = info.illness;
        this.illnessType = info.illnessType;

        this.takenCareOf = false;
    }
}
