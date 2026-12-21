import Workspace from "./workspace"
import {chatGPTSignInPath} from './chatgpt-auth'
export default function Page(){return <Workspace signInPath={chatGPTSignInPath('/')}/>} 
