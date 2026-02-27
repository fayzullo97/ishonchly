import { BotContext } from '../middleware/auth';
import { transcribeAudio } from '../../services/ai';
import { processAndAnalyzeMessage } from '../../services/analysis';
import { storeMessage } from '../../database/messages';
import logger from '../../utils/logger';
import axios from 'axios';

/**
 * Handle voice messages — download, transcribe, and process
 */
export async function handleVoiceMessage(ctx: BotContext) {
    try {
        const msg = ctx.message;
        if (!msg || !('voice' in msg)) return;

        const userId = ctx.from!.id;
        const chatId = ctx.chat!.id;

        await ctx.reply('🎤 Transcribing your voice message...');

        // Get file URL from Telegram
        const fileId = msg.voice.file_id;
        const file = await ctx.telegram.getFile(fileId);
        const fileUrl = `https://api.telegram.org/file/bot${process.env.TELEGRAM_BOT_TOKEN}/${file.file_path}`;

        // Download the audio file
        const response = await axios.get(fileUrl, { responseType: 'arraybuffer' });
        const audioBuffer = Buffer.from(response.data);

        // Store voice message reference
        await storeMessage({
            message_id: msg.message_id,
            chat_id: chatId,
            user_id: userId,
            message_type: 'voice',
            content: null,
            raw_data: { file_id: fileId, duration: msg.voice.duration },
        });

        // Transcribe the audio
        const transcription = await transcribeAudio(audioBuffer, 'voice.ogg');

        if (!transcription.text || transcription.text.trim() === '') {
            await ctx.reply(
                '🎵 I couldn\'t transcribe any speech from your voice message.\n\n' +
                'If this was music, song identification is coming soon! 🎶\n' +
                'If it was speech, please try recording in a quieter environment.'
            );
            return;
        }

        // Show transcription
        await ctx.reply(`📝 *I heard:*\n"${transcription.text}"`, { parse_mode: 'Markdown' });

        // Process the transcribed text as a regular message
        const { responses } = await processAndAnalyzeMessage({
            message_id: msg.message_id,
            chat_id: chatId,
            user_id: userId,
            text: transcription.text,
        });

        for (const resp of responses) {
            await ctx.reply(resp, { parse_mode: 'Markdown' });
        }

        if (responses.length === 0 && ctx.chat?.type === 'private') {
            // If no actionable items, generate a response
            const { generateResponse } = await import('../../services/ai');
            const aiResponse = await generateResponse(transcription.text, {
                userName: ctx.from?.first_name,
            });
            await ctx.reply(aiResponse, { parse_mode: 'Markdown' });
        }
    } catch (error) {
        logger.error('Voice message handler error', { error });
        await ctx.reply('⚠️ I had trouble processing your voice message. Please try again or send a text message instead.');
    }
}
