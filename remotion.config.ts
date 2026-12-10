import { Config } from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setCrf(26); // Discordの無料添付上限(10MB)に収めるため少し圧縮
Config.setOverwriteOutput(true);
