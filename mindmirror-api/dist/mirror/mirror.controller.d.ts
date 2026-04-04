import { MirrorService } from './mirror.service.js';
export declare class MirrorController {
    private mirrorService;
    constructor(mirrorService: MirrorService);
    generate(userId: string): Promise<any>;
    getLetters(userId: string): Promise<any[]>;
}
