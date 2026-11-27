import client from '@/infrastructure/osu-api/osu-api-app-client'
import { mapScores } from '@/modules/quests/private/quests-generation/user-scores-mapper'
import type { OsuRecentScores } from '@/shared/types/api-responses/user-recent-scores.types'
import QuestsRepository from '@/modules/quests/quests.repository'
import type { MappedScore } from './private/quests-generation/user-scores-mapper'
import type { QuestRequirements } from './quests.types'

const fakeQuestCompletion: boolean = true

class QuestCompletionService {
    constructor(private readonly questsRepository: QuestsRepository) {}

    async evaluateQuestsCompletion(userOsuId: number, questId: number): Promise<boolean> {
        const quest = await this.questsRepository.getQuestById(questId)
        if (!quest || (quest.requirements.acc === null && quest.requirements.combo === null)) {
            throw new Error('Quest not found or the requirements are invalid')
        }

        const userScores = await this.getUserRecentScores(userOsuId, 50)
        const scores = userScores.filter((score) => score.beatmap_id === quest.beatmapId)

        let res = this.areRequirementsMet(scores, quest.requirements)

        if (!res && fakeQuestCompletion) {
            const fakedScores = await this.fakeQuestCompletion(questId, userOsuId)
            res = this.areRequirementsMet(fakedScores, quest.requirements)
            if (!res) throw new Error('Failed to verify faked quest completion')
            console.log('Faked quest completion')
        }

        return res
    }

    areRequirementsMet(scores: MappedScore[], questRequirements: QuestRequirements): boolean {
        return scores.some(
            (score) =>
                this.isScoreSatisfiesCombo(questRequirements.combo, score) &&
                this.isScoreSatisfiesAccuracy(questRequirements.acc, score),
        )
    }

    isScoreSatisfiesCombo(questComboCondition: number | null, score: MappedScore): boolean {
        if (questComboCondition === null) {
            return true
        }
        return score.max_combo >= questComboCondition
    }

    isScoreSatisfiesAccuracy(questAccuracyCondition: number | null, score: MappedScore) {
        if (questAccuracyCondition === null) {
            return true
        }
        return score.max_combo >= questAccuracyCondition
    }

    private async getUserRecentScores(userOsuId: number, amount: number) {
        const res = await client.get<OsuRecentScores>(
            `/users/${userOsuId}/scores/recent?include_fails=1&limit=${amount}`,
        )
        return mapScores(res.data)
    }

    async fakeQuestCompletion(questId: number, userOsuId: number): Promise<MappedScore[]> {
        const quest = await this.questsRepository.getQuestById(questId)
        if (!quest) {
            throw new Error('Quest not found')
        }

        return [
            {
                accuracy: quest.requirements.acc ?? 100,
                max_combo: quest.requirements.combo ?? 1000,
                mode: 'osu',
                mods: [],
                passed: true,
                pp: 100,
                rank: 'SS',
                score: 20751,
                statistics: {
                    count_100: 100,
                    count_300: 10,
                    count_50: 5,
                    count_geki: null,
                    count_katu: null,
                    count_miss: 1,
                },
                user_id: userOsuId,
                beatmap_id: quest.beatmapId,
            },
        ]
    }
}

export default QuestCompletionService
