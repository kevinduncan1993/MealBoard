import { CircleMember } from '../models/circles';
import { Recipe } from '../models/recipes';

export interface ConflictResult {
  hasConflict: boolean;
  conflictingMembers: string[];
  conflictingTags: string[];
}

/**
 * Check if a recipe conflicts with any circle member's dietary restrictions.
 */
export function checkDietaryConflict(recipe: Recipe, members: CircleMember[]): ConflictResult {
  const conflictingMembers: string[] = [];
  const conflictingTagsSet = new Set<string>();

  for (const member of members) {
    const profile = member.dietary_profile as { allergies?: string[]; preferences?: string[] } | null;
    if (!profile) continue;

    const allergies = profile.allergies || [];
    const conflicts = recipe.dietary_tags.filter((tag) =>
      allergies.some((allergy) => allergy.toLowerCase() === tag.toLowerCase())
    );

    if (conflicts.length > 0) {
      conflictingMembers.push(member.user_id);
      conflicts.forEach((c) => conflictingTagsSet.add(c));
    }
  }

  return {
    hasConflict: conflictingMembers.length > 0,
    conflictingMembers,
    conflictingTags: [...conflictingTagsSet],
  };
}

/**
 * Filter recipes that are safe for all circle members.
 */
export function filterSafeRecipes(recipes: Recipe[], members: CircleMember[]): Recipe[] {
  const allAllergies = new Set(
    members.flatMap((m) => {
      const profile = m.dietary_profile as { allergies?: string[] } | null;
      return profile?.allergies || [];
    }).map((a) => a.toLowerCase())
  );

  return recipes.filter((recipe) =>
    !recipe.dietary_tags.some((tag) => allAllergies.has(tag.toLowerCase()))
  );
}
