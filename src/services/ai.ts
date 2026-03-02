import OpenAI from 'openai';
import logger from '../utils/logger';
import { AnalysisResult, TranscriptionResult } from '../types';

let openai: OpenAI;

function getOpenAIClient(): OpenAI {
    if (!openai) {
        const apiKey = process.env.OPENCLAW_GATEWAY_TOKEN || process.env.OPENAI_API_KEY;
        const baseURL = process.env.OPENCLAW_GATEWAY_URL;

        if (!apiKey) {
            throw new Error('API Key must be set (OPENCLAW_GATEWAY_TOKEN or OPENAI_API_KEY)');
        }

        openai = new OpenAI({
            apiKey,
            baseURL: baseURL || undefined
        });

        if (baseURL) {
            logger.info(`Initialized AI client pointing to OpenClaw Gateway: ${baseURL}`);
        } else {
            logger.info('Initialized AI client pointing to default OpenAI API');
        }
    }
    return openai;
}

// Helper to get the current AI model
function getAiModel(): string {
    return process.env.AI_MODEL || 'gpt-4o-mini';
}

/**
 * Analyze a message for tasks, events, reminders using AI
 */
export async function analyzeMessage(
    messageText: string,
    conversationContext: string[],
    userTimezone: string
): Promise<AnalysisResult> {
    const client = getOpenAIClient();

    const systemPrompt = `You are an AI assistant that analyzes conversation messages to extract actionable items.
Your job is to identify:
1. **Tasks**: Commitments, action items, things someone needs to do
2. **Events**: Meetings, appointments, scheduled activities
3. **Reminders**: Things the user wants to be reminded about
4. **Special Dates**: Birthdays, anniversaries, holidays mentioned
5. **Integration Suggestions**: Services that could help (e.g., if meeting discussed, suggest Google Calendar)

Current timezone: ${userTimezone}
Current date/time: ${new Date().toISOString()}

IMPORTANT RULES:
- Only extract items that are clearly actionable or scheduled
- Parse relative dates like "tomorrow", "next week", "in 2 hours" relative to current date/time
- Differentiate between tentative and confirmed items
- If no actionable items found, return empty arrays
- Be conservative — don't create tasks from casual conversation
- Return a brief, helpful response if the message is a direct question or command to the bot

Respond in JSON format:
{
  "tasks": [{"title": "...", "description": "...", "due_date": "ISO8601", "priority": "low|medium|high|urgent", "assigned_to": "...", "tags": [...]}],
  "events": [{"title": "...", "description": "...", "start_time": "ISO8601", "end_time": "ISO8601", "location": "...", "attendees": [...], "meeting_type": "..."}],
  "reminders": [{"title": "...", "description": "...", "remind_at": "ISO8601", "repeat_interval": "daily|weekly|monthly|yearly|null"}],
  "specialDates": [{"title": "...", "date": "YYYY-MM-DD", "type": "birthday|anniversary|holiday|other", "person": "..."}],
  "integrationSuggestions": [{"service": "...", "reason": "...", "action": "..."}],
  "response": "Optional response message if the user is talking to the bot directly, or null"
}`;

    const contextMessages = conversationContext.slice(-10).map((msg) => `- ${msg}`).join('\n');

    try {
        const completion = await client.chat.completions.create({
            model: getAiModel(),
            messages: [
                { role: 'system', content: systemPrompt },
                {
                    role: 'user',
                    content: `Recent conversation context:\n${contextMessages}\n\nNew message to analyze:\n"${messageText}"`,
                },
            ],
            response_format: { type: 'json_object' },
            temperature: 0.3,
            max_tokens: 1500,
        });

        const content = completion.choices[0]?.message?.content;
        if (!content) {
            return emptyResult();
        }

        const parsed = JSON.parse(content) as AnalysisResult;
        return {
            tasks: parsed.tasks || [],
            events: parsed.events || [],
            reminders: parsed.reminders || [],
            specialDates: parsed.specialDates || [],
            integrationSuggestions: parsed.integrationSuggestions || [],
            response: parsed.response || null,
        };
    } catch (error: any) {
        logger.error('AI analysis failed', {
            error: error?.message || error,
            status: error?.status,
            code: error?.code,
        });
        return emptyResult();
    }
}

/**
 * Generate a natural language response for a direct user query
 */
export async function generateResponse(
    userMessage: string,
    context: {
        tasks?: any[];
        events?: any[];
        reminders?: any[];
        userName?: string;
    }
): Promise<string> {
    const client = getOpenAIClient();

    const systemPrompt = `You are a friendly AI productivity assistant in a Telegram bot.
You help users manage tasks, schedules, reminders, and integrations.
Keep responses concise, use emoji for visual appeal, and be helpful.
User's name: ${context.userName || 'there'}

Available context:
- Active tasks: ${JSON.stringify(context.tasks?.slice(0, 5) || [])}
- Upcoming events: ${JSON.stringify(context.events?.slice(0, 5) || [])}
- Active reminders: ${JSON.stringify(context.reminders?.slice(0, 5) || [])}

If the user asks about their schedule or tasks, use the context above.
If you can't help with something, explain clearly why.`;

    try {
        const completion = await client.chat.completions.create({
            model: getAiModel(),
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userMessage },
            ],
            temperature: 0.7,
            max_tokens: 800,
        });

        return completion.choices[0]?.message?.content || "I'm sorry, I couldn't process that. Try again?";
    } catch (error: any) {
        logger.error('AI response generation failed', {
            error: error?.message || error,
            status: error?.status,
            code: error?.code,
            baseURL: client.baseURL,
        });
        return "⚠️ I'm having trouble thinking right now. Please try again in a moment.";
    }
}

/**
 * Transcribe audio using Whisper API
 */
export async function transcribeAudio(audioBuffer: Buffer, filename: string = 'audio.ogg'): Promise<TranscriptionResult> {
    const client = getOpenAIClient();

    try {
        const file = new File([audioBuffer], filename, { type: 'audio/ogg' });

        const transcription = await client.audio.transcriptions.create({
            file,
            model: 'whisper-1',
            response_format: 'verbose_json',
        });

        return {
            text: transcription.text,
            language: (transcription as any).language || 'unknown',
            confidence: 1.0,
            is_music: false, // Whisper primarily handles speech
        };
    } catch (error) {
        logger.error('Audio transcription failed', { error });
        return {
            text: '',
            language: 'unknown',
            confidence: 0,
            is_music: false,
        };
    }
}

function emptyResult(): AnalysisResult {
    return {
        tasks: [],
        events: [],
        reminders: [],
        specialDates: [],
        integrationSuggestions: [],
        response: null,
    };
}
