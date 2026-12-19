import {localBindings} from '../local.mjs';
export const mockEnv=()=>({...localBindings(':memory:'),ADMIN_EMAIL:'studio@localhost.test',STYTCH_PROJECT_ID:'project-live-unit',STYTCH_SECRET:'local-test-only'});
export function identity(id){
 const email_id='address-'+id;
 return {user:{user_id:id,emails:[{email:id+'@localhost.test',email_id,verified:true}]},
 session:{user_id:id,authentication_factors:[{email_factor:{email_id}}]},session_token:'session-'+id}
}
