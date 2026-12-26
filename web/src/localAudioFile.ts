/** Some iOS document providers tag MP3s as generic binary or omit MIME.
 * Prefer the recognized extension; always use the actual file bytes locally. */
export const AUDIO_ACCEPT='.mp3,.m4a,.aac,.wav,.aif,.aiff,.ogg,.oga,.opus,.flac,.mp4,audio/*'
const types:Record<string,string>={mp3:'audio/mpeg',m4a:'audio/mp4',aac:'audio/aac',wav:'audio/wav',aif:'audio/aiff',aiff:'audio/aiff',ogg:'audio/ogg',oga:'audio/ogg',opus:'audio/ogg',flac:'audio/flac',mp4:'audio/mp4'}
export function localAudioMime(name:string,type:string){
 const ext=name.toLowerCase().split('.').pop()??''
 if(types[ext])return types[ext]
 return type.toLowerCase().startsWith('audio/')?type:''
}
export async function prepareLocalAudio(file:File){
 const type=localAudioMime(file.name,file.type)
 if(!type)throw new Error('Escolha um arquivo de áudio, como MP3 ou M4A.')
 if(!file.size)throw new Error('O arquivo está vazio. Baixe o áudio no app Arquivos primeiro.')
 // Materialize the file before the document picker releases its provider.
 const data=await file.arrayBuffer()
 if(!data.byteLength)throw new Error('Não foi possível ler o arquivo de áudio.')
 return {name:file.name,blob:new Blob([data],{type})}
}
