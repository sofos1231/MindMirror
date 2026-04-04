import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';

@Injectable()
export class PeopleService {
  constructor(
    private supabaseService: SupabaseService,
    private claudeService: ClaudeService,
  ) {}

  async getPeople(userId: string) {
    return this.supabaseService.getPeople(userId);
  }

  async getInsights(userId: string): Promise<string[]> {
    const people = await this.supabaseService.getPeople(userId);
    if (people.length === 0) return [];
    return this.claudeService.generateRelationshipInsights(people);
  }

  async getPersonInsights(userId: string, personId: string): Promise<string[]> {
    const people = await this.supabaseService.getPeople(userId);
    const person = people.find((p: any) => p.id === personId);
    if (!person) return [];
    return this.claudeService.generatePersonInsights(person);
  }

  async updateNotes(userId: string, id: string, notes: string) {
    return this.supabaseService.updatePersonNotes(userId, id, notes);
  }

  async deletePerson(userId: string, id: string) {
    return this.supabaseService.deletePerson(userId, id);
  }
}
