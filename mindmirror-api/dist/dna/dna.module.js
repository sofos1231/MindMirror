"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DnaModule = void 0;
const common_1 = require("@nestjs/common");
const dna_controller_js_1 = require("./dna.controller.js");
const dna_service_js_1 = require("./dna.service.js");
let DnaModule = class DnaModule {
};
exports.DnaModule = DnaModule;
exports.DnaModule = DnaModule = __decorate([
    (0, common_1.Module)({
        controllers: [dna_controller_js_1.DnaController],
        providers: [dna_service_js_1.DnaService],
    })
], DnaModule);
//# sourceMappingURL=dna.module.js.map