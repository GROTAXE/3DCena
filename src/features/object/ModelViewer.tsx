import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Box, Boxes, Expand, Grid2x2, Minus, Plus, RotateCcw, Scan, Shrink } from 'lucide-react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

type View = 'iso'|'front'|'top'|'side'
type Action = View|'fit'|'zoomIn'|'zoomOut'|'wire'|'grid'|'bounds'
const directions = {iso:[1.35,-1.7,1.15],front:[0,-1,0],side:[1,0,0],top:[0,-0.0001,1]}
const axes=['X','Y','Z'] as const

export function ModelViewer({positions}:{positions:Float32Array}) {
  const {t}=useTranslation()
  const host=useRef<HTMLDivElement>(null)
  const action=useRef<(key:Action)=>void>(()=>{})
  const [unavailable,setUnavailable]=useState(false)
  const [large,setLarge]=useState(false)
  const [mode,setMode]=useState({grid:true,wire:false,bounds:false})
  useEffect(()=>{
    if(!large) return
    const escape=(event:KeyboardEvent)=>{if(event.key==='Escape')setLarge(false)}
    window.addEventListener('keydown',escape)
    return ()=>window.removeEventListener('keydown',escape)
  },[large])
  useEffect(()=>{
    if(unavailable) return
    const node=host.current!
    let renderer:THREE.WebGLRenderer
    try {renderer=new THREE.WebGLRenderer({antialias:true,alpha:true})}
    catch {setUnavailable(true);return}
    const canvas=renderer.domElement
    node.prepend(canvas)
    const scene=new THREE.Scene()
    const geometry=new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.BufferAttribute(positions,3))
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
    const radius=geometry.boundingSphere!.radius || 1
    const material=new THREE.MeshStandardMaterial({color:0x39a8ec,roughness:.52,metalness:.18,
      flatShading:true,side:THREE.DoubleSide})
    const mesh=new THREE.Mesh(geometry,material)
    const bounds=new THREE.Box3Helper(geometry.boundingBox!,0xeca33b)
    bounds.visible=false
    const grid=new THREE.GridHelper(radius*5,30,0x337daa,0x618fb2)
    grid.rotation.x=Math.PI/2
    grid.position.z=geometry.boundingBox!.min.z-radius*.004
    grid.material.transparent=true
    grid.material.opacity=.35
    scene.add(mesh,bounds,grid,new THREE.HemisphereLight(0xf4fbff,0xa7cdff,1.35))
    const camera=new THREE.PerspectiveCamera(38,1,radius/1000,radius*200)
    camera.up.set(0,0,1)
    const keyLight=new THREE.DirectionalLight(0xffffff,2.4)
    keyLight.position.set(3,5,4)
    const rimLight=new THREE.DirectionalLight(0xc9faff,2.6)
    rimLight.position.set(-4,1,-3)
    camera.add(keyLight,rimLight)
    scene.add(camera)
    camera.position.fromArray(directions.iso).normalize().multiplyScalar(radius*4)
    const orbit=new OrbitControls(camera,canvas)
    orbit.minDistance=radius*.02
    orbit.maxDistance=radius*80
    const arrows=Array.from(node.querySelectorAll('g'))
    function draw(){
      renderer.render(scene,camera)
      const inverse=camera.quaternion.clone().invert()
      arrows.forEach((g,i)=>{
        const v=new THREE.Vector3().setComponent(i,1).applyQuaternion(inverse)
        g.children[0].setAttribute('x2',String(v.x*18))
        g.children[0].setAttribute('y2',String(-v.y*18))
        g.children[1].setAttribute('x',String(v.x*26))
        g.children[1].setAttribute('y',String(-v.y*26))
      })
    }
    function fit(view?:View) {
      const dir=view ? new THREE.Vector3().fromArray(directions[view]) : camera.position.clone().sub(orbit.target)
      const angle=Math.atan(Math.tan(camera.fov*Math.PI/360)*Math.min(camera.aspect,1))
      orbit.target.set(0,0,0)
      camera.position.copy(dir.normalize().multiplyScalar(1.09*radius/Math.sin(angle)))
      orbit.update()
      draw()
    }
    action.current=(name)=>{
      if(name==='wire'||name==='grid'||name==='bounds'){
        if(name==='wire') material.wireframe=!material.wireframe
        if(name==='grid') grid.visible=!grid.visible
        if(name==='bounds') bounds.visible=!bounds.visible
        setMode({wire:material.wireframe,grid:grid.visible,bounds:bounds.visible})
      } else if(name==='zoomIn'||name==='zoomOut'){
        camera.position.sub(orbit.target).multiplyScalar(name==='zoomIn'?.8:1.25).add(orbit.target)
        orbit.update()
      } else fit(name==='fit'?undefined:name)
      draw()
    }
    let previousAspect=0
    function resize(){
      const w=node.clientWidth,h=node.clientHeight
      if(!w||!h) return
      renderer.setPixelRatio(Math.min(window.devicePixelRatio,2))
      renderer.setSize(w,h,false)
      camera.aspect=w/h
      camera.updateProjectionMatrix()
      if(previousAspect!==camera.aspect) fit(previousAspect?undefined:'iso')
      else draw()
      previousAspect=camera.aspect
    }
    const observer=new ResizeObserver(resize)
    const failed=()=>setUnavailable(true)
    canvas.addEventListener('webglcontextlost',failed)
    orbit.addEventListener('change',draw)
    observer.observe(node)
    resize()
    return ()=>{
      action.current=()=>{}
      observer.disconnect()
      canvas.removeEventListener('webglcontextlost',failed)
      orbit.removeEventListener('change',draw)
      orbit.dispose()
      geometry.dispose()
      material.dispose()
      grid.dispose()
      bounds.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    }
  },[positions,unavailable])

  return <section className={'model-view'+(large?' enlarged':'')} aria-label={t('obj.viewer')}>
    <div className="viewport" ref={host}>
      {unavailable && <p role="status">{t('obj.noGL')}</p>}
      {!unavailable && <svg viewBox="-35 -35 70 70" className="axes" aria-hidden="true">
        {axes.map((axis,i)=><g key={axis} color={['#fd6669','#25b77d','#379eff'][i]}>
          <line stroke="currentColor" strokeWidth="2"/>
          <text fill="currentColor" fontSize="11" fontWeight="700" textAnchor="middle" dominantBaseline="central">{axis}</text>
        </g>)}
      </svg>}
    </div>
    {!unavailable && <>
      <div className="view-tools">
        {([['iso',RotateCcw],['fit',Scan],['zoomIn',Plus],['zoomOut',Minus],['wire',Boxes],['grid',Grid2x2],['bounds',Box]] as const).map(([name,Icon])=>
          <button key={name} type="button" onClick={()=>action.current(name)} title={t('obj.'+name)}
            aria-label={t('obj.'+name)} aria-pressed={name in mode?mode[name as keyof typeof mode]:undefined}><Icon/></button>)}
      </div>
      <div className="view-presets">
        {(['front','top','side'] as const).map(view=><button type="button" key={view}
          onClick={()=>action.current(view)}>{t('obj.'+view)}</button>)}
      </div>
    </>}
    {(!unavailable||large) && <button className="view-size" aria-label={t(large?'obj.shrink':'obj.expand')} onClick={()=>setLarge(!large)}>
      {large?<Shrink/>:<Expand/>}
    </button>}
  </section>
}
