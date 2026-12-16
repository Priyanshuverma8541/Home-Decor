with open('c:/Users/priya/Desktop/savitri-livings/frontend/src/components/ui/ALIAAvatarStage.jsx', 'r') as f:
    content = f.read()

# 1. Update Character function signature and Face call
old_char = 'function Character({ state, profile, text, voiceRate }) {'
new_char = 'function Character({ state, profile, text, voiceRate, expression = "neutral", boundaries = [], speakStartTime = null }) {'
content = content.replace(old_char, new_char, 1)

old_face_call = '<Face state={state} profile={profile} text={text} voiceRate={voiceRate} skin={skin} irisColor={irisColor} />'
new_face_call = '<Face state={state} profile={profile} text={text} voiceRate={voiceRate} skin={skin} irisColor={irisColor} expression={expression} boundaries={boundaries} speakStartTime={speakStartTime} />'
content = content.replace(old_face_call, new_face_call, 1)

# 2. Update Scene function signature and Character call
old_scene = 'function Scene({ state, config, text, voiceRate }) {'
new_scene = 'function Scene({ state, config, text, voiceRate, expression = "neutral", boundaries = [], speakStartTime = null }) {'
content = content.replace(old_scene, new_scene, 1)

old_char_call = '<Character state={state} profile={profile} text={text} voiceRate={voiceRate} />'
new_char_call = '<Character state={state} profile={profile} text={text} voiceRate={voiceRate} expression={expression} boundaries={boundaries} speakStartTime={speakStartTime} />'
content = content.replace(old_char_call, new_char_call, 1)

# 3. Update ProceduralALIAAvatarStage signature and Scene call
old_proc = 'function ProceduralALIAAvatarStage({ state = "idle", config = {}, className = "", compact = false, text = "", voiceRate = 1 }) {'
new_proc = 'function ProceduralALIAAvatarStage({ state = "idle", config = {}, className = "", compact = false, text = "", voiceRate = 1, expression = "neutral", boundaries = [], speakStartTime = null }) {'
content = content.replace(old_proc, new_proc, 1)

old_scene_call = '<Scene state={state} config={config} text={text} voiceRate={voiceRate} />'
new_scene_call = '<Scene state={state} config={config} text={text} voiceRate={voiceRate} expression={expression} boundaries={boundaries} speakStartTime={speakStartTime} />'
content = content.replace(old_scene_call, new_scene_call, 1)

# 4. Update ALIAAvatarStage to pass expression to ProceduralALIAAvatarStage fallback
old_export = '''<AliaAvatarSwitch
        state={state}
        config={config}
        compact={compact}
        className="alia-realistic-avatar"
        fallback={<ProceduralALIAAvatarStage state={state} config={config} compact={compact} text={text} voiceRate={voiceRate} />}'''
new_export = '''<AliaAvatarSwitch
        state={state}
        config={config}
        compact={compact}
        className="alia-realistic-avatar"
        fallback={<ProceduralALIAAvatarStage state={state} config={config} compact={compact} text={text} voiceRate={voiceRate} expression={expression} />}'''
content = content.replace(old_export, new_export, 1)

with open('c:/Users/priya/Desktop/savitri-livings/frontend/src/components/ui/ALIAAvatarStage.jsx', 'w') as f:
    f.write(content)
print('ALL REPLACEMENTS DONE')