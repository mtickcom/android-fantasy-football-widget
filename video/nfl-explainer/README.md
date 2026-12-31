# NFL explainer video (facts as of 2026-12-31)

Edit `script.json` (narration) and `scenes.js` (animation), then:

    python tts.py <dir with kokoro-v1.0.onnx and voices-v1.0.bin>   # needs kokoro-onnx, soundfile
    python mix.py && ffmpeg -y -i build/mix_raw.wav -af loudnorm=I=-15:TP=-1.5 -ar 48000 -ac 2 build/mix.wav
    npm install && node render.mjs 1900 video out/nfl.mp4           # needs playwright, ffmpeg

`render.mjs` reads Inter from /usr/share/fonts/opentype/inter. Voice model: kokoro-onnx release `model-files-v1.0`.
