import { ProfileService } from './profile.service.js';
export declare class ProfileController {
    private profileService;
    constructor(profileService: ProfileService);
    getProfile(userId: string): Promise<any>;
    updatePreferences(userId: string, body: {
        tone?: string;
        preferences?: Record<string, any>;
        language?: string;
    }): Promise<any>;
    seedProfile(userId: string, body: {
        name: string;
        seed_1: string;
        seed_2: string;
        seed_3: string;
    }): Promise<{
        success: boolean;
    }>;
}
