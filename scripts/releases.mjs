import { mkdir, rename, symlink, readlink, rm, readdir, readFile, writeFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { domains } from './build.mjs';

const versionPattern=/^\d{13}-[a-f0-9]{8}$/;
async function readPointer(folder,pointer) {
  const link=await readlink(resolve(folder,pointer)).catch(error=>{
    if(error.code!=='ENOENT') throw error;
    return null;
  });
  if (link && (!link.startsWith('versions/') || !versionPattern.test(link.slice(9)))) throw Error('Invalid release pointer');
  return link;
}
async function switchPointer(folder,name,target) {
  const temp=resolve(folder,'.'+name+'.'+randomUUID());
  await symlink(target,temp,'dir');
  try{await rename(temp,resolve(folder,name));}
  finally{await rm(temp,{force:true});}
}
export async function readCurrentRelease(root,site) {
  if(!domains.includes(site)) throw Error('Unknown site');
  const folder=resolve(root,site);
  const current=await readPointer(folder,'current');
  return current ? JSON.parse(await readFile(resolve(folder,current,'release.json'),'utf8')) : null;
}

export async function publish({ root, site, fingerprint, prices, render, verify }) {
  if(!domains.includes(site)) throw Error('Unknown site');
  const folder=resolve(root,site);
  const old=await readPointer(folder,'current');
  if(old){
    const current=JSON.parse(await readFile(resolve(folder,old,'release.json'),'utf8'));
    if(current.fingerprint===fingerprint) return { version:basename(old), changed:false };
  }
  const version=String(Date.now())+'-'+randomUUID().slice(0,8);
  const target='versions/'+version;
  const candidate=resolve(folder,target);
  await mkdir(candidate,{recursive:true});
  try{
    await render(site,candidate);
    await verify(site,candidate);
    await writeFile(resolve(candidate,'release.json'),JSON.stringify({version,fingerprint,prices})+'\n');
    if(old) await switchPointer(folder,'previous',old);
    await switchPointer(folder,'current',target);
  }catch(error){
    await rm(candidate,{recursive:true,force:true});
    throw error;
  }
  await keepRecent(folder).catch(error=>console.error('Release retention:',error.message));
  return { version, changed:true };
}
export async function rollback(root,site) {
  if(!domains.includes(site)) throw Error('Unknown site');
  const folder=resolve(root,site);
  const current=await readPointer(folder,'current');
  const previous=await readPointer(folder,'previous');
  if(!current||!previous||current===previous) throw Error('No previous release to restore');
  await readFile(resolve(folder,previous,'release.json'));
  await switchPointer(folder,'current',previous);
  await switchPointer(folder,'previous',current);
  return basename(previous);
}
async function keepRecent(folder) {
  const versions=resolve(folder,'versions');
  const names=(await readdir(versions)).filter(name=>versionPattern.test(name)).sort().reverse();
  const keep=new Set([...names.slice(0,4),...[await readPointer(folder,'current'),await readPointer(folder,'previous')].filter(Boolean).map(path=>basename(path))]);
  for(const name of names) if(!keep.has(name)) await rm(resolve(versions,name),{recursive:true,force:true});
}
