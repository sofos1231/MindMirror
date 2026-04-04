"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DailyObservationModule = void 0;
const common_1 = require("@nestjs/common");
const daily_observation_controller_js_1 = require("./daily-observation.controller.js");
const daily_observation_service_js_1 = require("./daily-observation.service.js");
const observation_scheduler_service_js_1 = require("./observation-scheduler.service.js");
let DailyObservationModule = class DailyObservationModule {
};
exports.DailyObservationModule = DailyObservationModule;
exports.DailyObservationModule = DailyObservationModule = __decorate([
    (0, common_1.Module)({
        controllers: [daily_observation_controller_js_1.DailyObservationController],
        providers: [daily_observation_service_js_1.DailyObservationService, observation_scheduler_service_js_1.ObservationSchedulerService],
    })
], DailyObservationModule);
//# sourceMappingURL=daily-observation.module.js.map