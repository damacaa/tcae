const MAX_PATIENTS = 4;

class GameManager {

    constructor(scene) {
        this.scene = scene;
        this.Reset();
        this.scene.entities.push(this);
    }

    GenerateBalancedTypes(count) {
        // Always include one 'first' isolation (Protector) and at least one 'last' isolation
        // (Estricte or Cutaneomucós), then fill remaining slots with distinct remaining types.
        let firstTypes = [];
        let lastTypes = [];
        let otherTypes = [];

        for (let t = 0; t < illnessTypes.length; t++) {
            let group = ISOLATION_PROTOCOLS[t] ? ISOLATION_PROTOCOLS[t].orderGroup : "middle";
            if (group === "first") firstTypes.push(t);
            else if (group === "last") lastTypes.push(t);
            else otherTypes.push(t);
        }

        let chosen = [];
        if (firstTypes.length > 0 && chosen.length < count) {
            chosen.push(firstTypes[Math.floor(Math.random() * firstTypes.length)]);
        }
        if (lastTypes.length > 0 && chosen.length < count) {
            chosen.push(lastTypes[Math.floor(Math.random() * lastTypes.length)]);
        }

        let pool = [];
        for (let t = 0; t < illnessTypes.length; t++) {
            if (!chosen.includes(t)) pool.push(t);
        }
        // Fisher-Yates shuffle pool
        for (let i = pool.length - 1; i > 0; i--) {
            let j = Math.floor(Math.random() * (i + 1));
            let tmp = pool[i];
            pool[i] = pool[j];
            pool[j] = tmp;
        }
        while (chosen.length < count) {
            if (pool.length > 0) {
                chosen.push(pool.pop());
            } else {
                chosen.push(Math.floor(Math.random() * illnessTypes.length));
            }
        }

        // Fisher-Yates shuffle final order across rooms H1-H4
        for (let i = chosen.length - 1; i > 0; i--) {
            let j = Math.floor(Math.random() * (i + 1));
            let tmp = chosen[i];
            chosen[i] = chosen[j];
            chosen[j] = tmp;
        }
        return chosen;
    }

    Reset() {
        this.patients = [];
        this.mistakes = [];
        this.mistakesToShow = [];
        this.treatedPatients = [];
        this.washedHands = false;
        this.washedHandsAntiseptic = false;
        this.tooManyMistakes = false;

        let balancedTypes = this.GenerateBalancedTypes(MAX_PATIENTS);
        for (let index = 0; index < MAX_PATIENTS; index++) {
            this.patients.push(new PatientInfo(balancedTypes[index]));
        }

        for (let i = 0; i < MAX_PATIENTS; i++) {
            this.scene.rooms.push(new Room(this.scene, 112 + (128 * i), 0, this.patients[i], i));
        }

        if (ui) {
            ui.UpdateStatusHUD();
        }
    }

    ResetHands() {
        this.washedHands = false;
        this.washedHandsAntiseptic = false;
        if (ui) {
            ui.UpdateStatusHUD();
        }
    }

    Update(time, delta) {
        if (this.mistakesToShow.length > 0 && ui && !ui.showingMessage && !this.scene.pause) {
            ui.ShowMessage(this.mistakesToShow[0], "warning");
            this.mistakesToShow.shift();
        }
    }

    CheckMistakesGoingIn(patient, player) {
        let proto = ISOLATION_PROTOCOLS[patient.illnessType];
        let checks = proto ? proto.checks : [false, false, false, false, false, false, false];
        let roomLabel = patient.room ? "Hab. " + (patient.room.id + 1) : "Habitació";
        let isolationName = illnessTypes[patient.illnessType] || "Desconegut";
        let ppeSummary = FormatRequiredPPE(patient.illnessType);
        let soapNeeded = FormatSoapNeeded(patient.illnessType);

        // Roba (EPI)
        for (let index = 0; index <= 5; index++) {
            if (!player.Wears(index) && checks[index]) {
                this.AddMistake({
                    "mistake": roomLabel + ": no portaves " + GARMENT_ARTICLES[index],
                    "val": 1,
                    "category": "Equipació",
                    "details": {
                        "context": roomLabel,
                        "illness": patient.illness,
                        "isolation": isolationName,
                        "done": "Has entrat sense " + GARMENT_ARTICLES[index] + ".",
                        "expected": "Calia posar-se " + GARMENT_ARTICLES[index] + ". EPI necessari: " + ppeSummary + "."
                    }
                });
            } else if (player.Wears(index) && !checks[index]) {
                this.AddMistake({
                    "mistake": roomLabel + ": no necessitaves " + GARMENT_ARTICLES[index],
                    "val": 0,
                    "category": "Equipació",
                    "details": {
                        "context": roomLabel,
                        "illness": patient.illness,
                        "isolation": isolationName,
                        "done": "Has entrat amb " + GARMENT_ARTICLES[index] + " posat.",
                        "expected": "No calia " + GARMENT_ARTICLES[index] + ". EPI necessari: " + ppeSummary + "."
                    }
                });
            }
        }

        // Llavat de mans
        if (!this.washedHands) {
            this.AddMistake({
                "mistake": roomLabel + ": no t'has llavat les mans!",
                "val": 1,
                "category": "Mans",
                "details": {
                    "context": roomLabel,
                    "illness": patient.illness,
                    "isolation": isolationName,
                    "done": "Has entrat sense llavar-te les mans.",
                    "expected": "Llavar-te les mans abans de vestir-te amb " + soapNeeded + "."
                }
            });
        } else {
            if (!this.washedHandsAntiseptic && checks[6]) {
                this.AddMistake({
                    "mistake": roomLabel + ": no has utilitzat el sabó antisèptic",
                    "val": 1,
                    "category": "Mans",
                    "details": {
                        "context": roomLabel,
                        "illness": patient.illness,
                        "isolation": isolationName,
                        "done": "T'has llavat les mans amb sabó normal.",
                        "expected": "Calia utilitzar sabó antisèptic abans de vestir-te."
                    }
                });
            } else if (this.washedHandsAntiseptic && !checks[6]) {
                this.AddMistake({
                    "mistake": roomLabel + ": no necessitaves el sabó antisèptic",
                    "val": 0,
                    "category": "Mans",
                    "details": {
                        "context": roomLabel,
                        "illness": patient.illness,
                        "isolation": isolationName,
                        "done": "T'has llavat les mans amb sabó antisèptic.",
                        "expected": "Amb sabó normal era suficient per a aquest aïllament."
                    }
                });
            }
        }

        // Ordre d'atenció als pacients (regit per ISOLATION_PROTOCOLS.orderGroup)
        let currentGroup = proto ? proto.orderGroup : "middle";
        if (currentGroup === "first") {
            for (let i = 0; i < this.treatedPatients.length; i++) {
                let otherPatient = this.treatedPatients[i];
                let otherProto = ISOLATION_PROTOCOLS[otherPatient.illnessType];
                if (!otherProto || otherProto.orderGroup !== "first") {
                    let otherRoom = otherPatient.room ? "Hab. " + (otherPatient.room.id + 1) + ": " : "";
                    this.AddMistake({
                        "mistake": "Ordre incorrecte: el pacient protector (" + roomLabel + ") ha d'anar sempre primer.",
                        "val": 1,
                        "category": "Ordre",
                        "details": {
                            "context": roomLabel,
                            "illness": patient.illness,
                            "isolation": isolationName,
                            "done": "Has atés abans " + otherRoom + otherPatient.illness + " (" + illnessTypes[otherPatient.illnessType] + ").",
                            "expected": "Atendre sempre primer els pacients amb aïllament protector."
                        }
                    });
                    break;
                }
            }
        } else if (currentGroup === "middle") {
            for (let i = 0; i < this.treatedPatients.length; i++) {
                let otherPatient = this.treatedPatients[i];
                let otherProto = ISOLATION_PROTOCOLS[otherPatient.illnessType];
                if (otherProto && otherProto.orderGroup === "last") {
                    let otherRoom = otherPatient.room ? "Hab. " + (otherPatient.room.id + 1) + ": " : "";
                    this.AddMistake({
                        "mistake": "Ordre incorrecte: els pacients estricte i cutaneomucós han d'anar sempre al final.",
                        "val": 1,
                        "category": "Ordre",
                        "details": {
                            "context": roomLabel,
                            "illness": patient.illness,
                            "isolation": isolationName,
                            "done": "Has entrat ací després d'atendre " + otherRoom + otherPatient.illness + " (" + illnessTypes[otherPatient.illnessType] + ").",
                            "expected": "Deixar sempre els aïllaments estricte i cutaneomucós per al final."
                        }
                    });
                    break;
                }
            }
        }

        if (!this.treatedPatients.includes(patient)) {
            this.treatedPatients.push(patient);
        }
    }

    CheckTrash(index, player) {
        if (!player.carriesTrash) {
            if (ui) {
                ui.ShowMessage("No portes brossa per a tirar", "info");
            }
            return false;
        }

        let tp = player.trashPatient;
        let proto = tp ? ISOLATION_PROTOCOLS[tp.illnessType] : null;
        let needsDoubleBag = proto ? proto.doubleBag : (player.trashId != 1);
        let roomLabel = tp && tp.room ? "Hab. " + (tp.room.id + 1) : "Residus";
        let illness = tp ? tp.illness : null;
        let isolation = tp ? illnessTypes[tp.illnessType] : null;

        let correct = true;
        if (index != player.trashId) {
            correct = false;
            this.AddMistake({
                "mistake": "Contenidor incorrecte (has usat el tipus " + index + ", tocava el tipus " + player.trashId + ")",
                "val": 1,
                "category": "Residus",
                "details": {
                    "context": roomLabel,
                    "illness": illness,
                    "isolation": isolation,
                    "done": "Has tirat la brossa al contenidor tipus " + index + ".",
                    "expected": "Tirar-la al " + FormatContainerExpected(player.trashId) + "."
                }
            });
        }

        if (needsDoubleBag && !player.secondBag) {
            correct = false;
            this.AddMistake({
                "mistake": "No has usat la segona bossa abans de tirar la brossa",
                "val": 0,
                "category": "Residus",
                "details": {
                    "context": roomLabel,
                    "illness": illness,
                    "isolation": isolation,
                    "done": "Has tirat la brossa sense posar-la en la segona bossa.",
                    "expected": "Usar el poal de fora o de l'avantsala (2a bossa) abans dels contenidors."
                }
            });
        }

        player.ThrowTrash();
        if (ui) {
            ui.DisableTrashIcon();
            ui.UpdateStatusHUD();
            if (correct) {
                ui.ShowMessage("Brossa depositada correctament!", "success");
            }
        }
        return true;
    }

    CheckRoomMistakes(pressures, roomTypes) {
        let feedback = [];
        for (let i = 0; i < this.scene.rooms.length; i++) {
            let room = this.scene.rooms[i];
            let patient = room.patient;
            let roomNum = i + 1;
            let roomLabel = "Hab. " + roomNum;
            let isolationName = illnessTypes[patient.illnessType] || "Desconegut";
            let chosenPressure = PRESSURE_LABELS[pressures[i]] || "Sense pressió";
            let expectedPressure = PRESSURE_LABELS[room.pressure] || "Sense pressió";
            let chosenType = roomTypes[i] ? "Amb avantsala" : "Sense avantsala";
            let expectedType = room.hasAnteroom ? "Amb avantsala" : "Sense avantsala";

            if (pressures[i] != room.pressure) {
                let msg = roomLabel + ": pressió incorrecta (has posat: " + chosenPressure + ")";
                feedback.push(msg);
                this.AddMistake({
                    "mistake": msg,
                    "val": 0,
                    "category": "Habitacions",
                    "details": {
                        "context": roomLabel,
                        "illness": patient.illness,
                        "isolation": isolationName,
                        "done": "Has assignat pressió: " + chosenPressure + ".",
                        "expected": "Calia assignar pressió: " + expectedPressure + "."
                    }
                }, true);
            }

            if (Boolean(roomTypes[i]) != Boolean(room.hasAnteroom)) {
                let msg = roomLabel + ": habitació incorrecta (has posat: " + chosenType + ")";
                feedback.push(msg);
                this.AddMistake({
                    "mistake": msg,
                    "val": 0,
                    "category": "Habitacions",
                    "details": {
                        "context": roomLabel,
                        "illness": patient.illness,
                        "isolation": isolationName,
                        "done": "Has assignat: " + chosenType + ".",
                        "expected": "Calia assignar: " + expectedType + "."
                    }
                }, true);
            }
        }
        return feedback;
    }

    WashHands(antiseptic, wearsAnyClothes) {
        if (wearsAnyClothes) {
            let worn = [];
            if (this.scene && this.scene.player) {
                for (let i = 0; i <= 5; i++) {
                    if (this.scene.player.Wears(i)) {
                        worn.push(GARMENT_NAMES[i]);
                    }
                }
            }
            let wornStr = worn.length > 0 ? " (" + worn.join(", ") + ")" : "";
            this.AddMistake({
                "mistake": "T'has llavat les mans després d'haver-te vestit",
                "val": 0,
                "category": "Mans",
                "details": {
                    "context": "Protocol general",
                    "illness": null,
                    "isolation": null,
                    "done": "T'has llavat les mans amb l'EPI ja posat" + wornStr + ".",
                    "expected": "Llavar-te sempre les mans abans de posar-te qualsevol peça de l'EPI."
                }
            }, true);
            if (ui) {
                ui.ShowMessage("Avís: t'has llavat les mans amb l'EPI posat!", "warning");
            }
        } else if (ui) {
            ui.ShowMessage(
                antiseptic ? "Mans llavades amb sabó antisèptic" : "Mans llavades amb sabó normal",
                "success"
            );
        }

        this.washedHands = true;
        this.washedHandsAntiseptic = Boolean(antiseptic);
        if (ui) {
            ui.UpdateStatusHUD();
        }
    }

    GetCriticalMistakes() {
        return this.mistakes.filter(m => m["val"] > 0);
    }

    GetMinorMistakes() {
        return this.mistakes.filter(m => m["val"] == 0);
    }

    GetMistakesString() {
        let s = "";
        for (let i = 0; i < this.mistakes.length; i++) {
            let prefix = this.mistakes[i]["val"] > 0 ? "[CRÍTIC] " : "[AVÍS] ";
            s += prefix + this.mistakes[i]["mistake"] + "\n";
        }
        return s;
    }

    AddMistake(mistake, skipToast = false) {
        if (mistake["val"] == 0 && !skipToast) {
            this.mistakesToShow.push(mistake["mistake"]);
        }
        this.mistakes.push(mistake);
    }
}
