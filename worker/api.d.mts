export function handleApi(request:Request,env:Record<string,string|undefined>):Promise<Response>;
export function validateSpeech(body:unknown):string|null;
export function publicError(error:unknown):string;
