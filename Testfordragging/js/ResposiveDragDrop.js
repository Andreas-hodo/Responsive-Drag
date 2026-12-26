class ResponsiveEvent{
    #events = new WeakMap()
    #overElement = null
    #enterElement = null
    #leaveElement = null
    #observer = null
    #CurrentlyDragging = null
    #ActivePointerId = null
    constructor(){
      this.Dragging = null
      this.#initGlobalListeners()
      this.#initObserver()
    }
    setOverElement(element){
      this.#overElement = element
    }
    getOverElement(){
      return this.#overElement
    }
    setEnterElement(element){
      this.#enterElement = element
    }
    getEnterElement(){
      return this.#enterElement
    }
    setleaveElement(element){
      this.#leaveElement = element
    }
    getleaveElement(){
      return this.#leaveElement
    }
    #addEvent(element,event){
      if(element instanceof Element) this.#events.set(element,event)        
    }
    getEvent(element){
      return element instanceof Element ? (this.#events.get(element) ?? null) : null 
    }
    #setCurrentlyDragging(element){
      this.#CurrentlyDragging = element
      this.setDragging(element)
    }
    getCurrentlyDragging(){
      return this.#CurrentlyDragging
    }
    setDragging(element){
      this.Dragging = element
    }
    getDragging(){
      return this.Dragging
    }
    enableEvent(element,event){
      const ev = this.getEvent(element);
      if(ev == null) return 
      ev.enabled[event] = true 
    }
    disableEvent(element,event){
      if(!(element instanceof Element)) return
      const ev = this.getEvent(element)
      if(ev == null) return
      if(event != "cancel" && event != "move"){
        console.warn(`The ${event} event was disabled!`)
        ev.enabled[event] = false
      }       
    }
    #restoreToDefault(event){
      this.#setCurrentlyDragging(null)
      this.#ActivePointerId = null
      this.stopObserving()
      event.restoreElements()
      this.setOverElement(null)
      this.setEnterElement(null)
      this.setleaveElement(null)
    }
    #initObserver(){
      this.#observer = new MutationObserver(mutations => {
        const element = this.getCurrentlyDragging()
        const event = this.getEvent(element)
        if(event == null) return
        const button = event.getButton()
        const parent = event.getparent()
        const touched = mutations.some(m => Array.prototype.some.call(m.removedNodes, n => n === element || n.contains(element)))
        if(!touched) return
        if(element.isConnected && parent === element.parentNode) return
        const overelement = this.getOverElement()
        this.#restoreToDefault(event)
        button.classList.remove(event.getLabel())
        const cancelEvent = new CustomEvent("ResponsiveDragCancel",{detail:{element,button,CanceloverElement:overelement,currParentNode:parent}})
        const endEvent = new CustomEvent("ResponsiveDragEnd",{detail:{element,button,EndoverElement:overelement,currParentNode:parent}})
        if(event.enabled.end) button.dispatchEvent(endEvent)
        if(event.enabled.cancel) button.dispatchEvent(cancelEvent)       
      })
    }
    startObserving(element){
      this.stopObserving()
      for(let n = element.parentNode; n; n = n.parentNode) this.#observer.observe(n,{childList:true}) 
    }
    stopObserving(){
     this.#observer.disconnect()
    }
    #initGlobalListeners(){
      const Eventhandler = (event,type,e) =>{//for the events that share the same pointer events
        const EventName = {move:"ResponsiveDragMove",drop:"ResponsiveDrop",end:"ResponsiveDragEnd",over:"ResponsiveDragOver",enter:"ResponsiveDragEnter",leave:"ResponsiveDragLeave",cancel:"ResponsiveDragCancel"}
        let customEvent = new CustomEvent(EventName[type],{detail:{}})
        switch(type){
          case "move":
            let MoveData = event.DragMove(e) 
            let {elementCopy,buttonCopy} = MoveData instanceof Object ? MoveData : {elementCopy:null,buttonCopy:null}
            if(!(elementCopy instanceof Element && buttonCopy instanceof Element)) return
            customEvent.detail["element"] = elementCopy
            customEvent.detail["button"] = buttonCopy 
            break;
          case "drop":
            let DropData = event.Drop(e)
            let {element,newParent} = DropData instanceof Object ? DropData : {element:null,newParent:null}
            if(!(element instanceof Element && newParent instanceof Element)) return
            customEvent.detail.drag = element
            customEvent.detail.drop = newParent    
            break;
          case "end":
            let DragEndData = event.DragEnd(e)
            let {Endelement,button,EndoverElement} = DragEndData instanceof Object ? DragEndData : {Endelement:null,button:null,EndoverElement:null}
            if(!(Endelement instanceof Element && button instanceof Element)) return
            customEvent.detail["element"] = Endelement
            customEvent.detail["button"] = button 
            customEvent.detail["EndoverElement"] = EndoverElement 
            break;
          case "over":
            let OverData = event.Over(e)
            let {Overelement,parent} = OverData instanceof Object ? OverData : {Overelement:null,parent:null}
            if(!(Overelement instanceof Element && parent instanceof Element)) return
            customEvent.detail["element"] = Overelement
            customEvent.detail["parent"] = parent 
            break;
          case "enter":
            let EnterData = event.DragEnter()
            let {Enterelement,EnterTargetElement} = EnterData instanceof Object ? EnterData : {Enterelement:null,EnterTargetElement:null}
            if(!(Enterelement instanceof Element && EnterTargetElement instanceof Element)) return
            customEvent.detail["element"] = Enterelement
            customEvent.detail["target"] = EnterTargetElement 
            break;
          case "leave":
            let LeaveData = event.DragLeave()
            let {Leaveelement,LeaveTargetElement} = LeaveData instanceof Object ? LeaveData : {Leaveelement:null,LeaveTargetElement:null}
            if(!(Leaveelement instanceof Element && LeaveTargetElement instanceof Element)) return
            customEvent.detail["element"] = Leaveelement
            customEvent.detail["target"] = LeaveTargetElement 
            break;
          case "cancel":
            let CancelData = event.DragCancel(e)
            let {Cancelelement,Cancelbutton,CanceloverElement} = CancelData instanceof Object ? CancelData : {Cancelelement:null,Cancelbutton:null,CanceloverElement:null}
            if(!(Cancelelement instanceof Element && Cancelbutton instanceof Element)) return
            customEvent.detail["element"] = Cancelelement
            customEvent.detail["button"] = Cancelbutton 
            customEvent.detail["CanceloverElement"] = CanceloverElement 
            break;
        }
        customEvent.detail["currParentNode"] = event.getparent()
        event.getButton().dispatchEvent(customEvent)
      } 
      this.#initPointermove(e =>{
        let event = this.getEvent(this.getCurrentlyDragging())
        if(event == null) return 
        Eventhandler(event,"move",e)
        Eventhandler(event,"over",e)
        Eventhandler(event,"enter",e)
        Eventhandler(event,"leave",e)
      }) 
      this.#initPointerup(e =>{
        let event = this.getEvent(this.getCurrentlyDragging())
        if(event == null) return
        try{
          Eventhandler(event,"end",e)
          Eventhandler(event,"cancel",e)
          Eventhandler(event,"drop",e)                                       
        }finally{
          this.#restoreToDefault(event)
          let button = event.getButton()
          const label = event.getLabel()
          button.classList.remove(label)
        }
      })
      this.#initPointercancel() 
      window.addEventListener("blur",() => {
        const element = this.getCurrentlyDragging()      
        const event = this.getEvent(element)       
        if(event == null) return
        const button = event.getButton()
        const overelement = this.getOverElement()
        this.#restoreToDefault(event)
        event.getButton().classList.remove(event.getLabel())
        const parent = event.getparent()
        const cancelEvent = new CustomEvent("ResponsiveDragCancel",{detail:{element,button,CanceloverElement:overelement,currParentNode:parent}})
        const endEvent = new CustomEvent("ResponsiveDragEnd",{detail:{element,button,EndoverElement:overelement,currParentNode:parent}})
        if(event.enabled.end) button.dispatchEvent(endEvent)
        if(event.enabled.cancel) button.dispatchEvent(cancelEvent) 
      })
    }
    #initPointerdown(button,callback){
      button.addEventListener("pointerdown",e => {callback(e)})
    }
    #initPointermove(callback){      
      document.addEventListener("pointermove",e => {
        if(e.pointerId !== this.#ActivePointerId) return
        callback(e)
      })
    }
    #initPointerup(callback){      
      document.addEventListener("pointerup",e => {
        if(e.pointerId !== this.#ActivePointerId) return
        callback(e)
      })
    }
    #initPointercancel(){
     document.addEventListener("pointercancel", e => {
        if(e.pointerId !== this.#ActivePointerId) return
        let event = this.getEvent(this.getCurrentlyDragging())
        if(event == null) return
        this.#restoreToDefault(event)
        let button = event.getButton()
        const label = event.getLabel()
        button.classList.remove(label)
     })
    }
    initEvent(element,button = element,EventData = {}){
      let label = EventData.label ?? "dragging"
      let dropTags = EventData.dropTags ?? ".container"
      let transforms = EventData.transforms ?? ["translate(0px,0px)","scale(1)","rotate(0deg)"]
      let enableButtons = EventData.enableButtons ?? [0,1,2,3,4]
      button.draggable = true
      let event = new DragDrop(element,button,label,dropTags,transforms)
      let buttonIds = event.getEnableButtons()
      enableButtons.forEach(btnId =>{if(!buttonIds.includes(btnId)) event.updateEnableButtons(btnId)})      
      this.#addEvent(element,event)
      event.SecureDrag()
      let startEvent = new CustomEvent("ResponsiveDragStart",{detail:{tag:label}})
      this.enableEvent(element,"move")
      this.enableEvent(element,"cancel")
      this.#initPointerdown(button, e =>{
        if(this.getCurrentlyDragging()){
          const currentDrag = this.getEvent(this.getCurrentlyDragging())
          this.#restoreToDefault(currentDrag)
          currentDrag.getButton().classList.remove(currentDrag.getLabel())
          return
        }
        let elementData = event.DragStart(e)
        const data = event.getData()
        let {elementCopy,buttonCopy} = elementData instanceof Object ? elementData : {elementCopy:null,buttonCopy:null}
        if(!(elementCopy instanceof Element && buttonCopy instanceof Element)) return
        this.#setCurrentlyDragging(data.element)
        this.#ActivePointerId = e.pointerId//for touch screens
        this.startObserving(data.element)
        startEvent.detail["element"] = elementCopy
        startEvent.detail["button"] = buttonCopy
        event.getButton().dispatchEvent(startEvent)  
      })
    }
}

class DragDrop{
  #OffsetX = 0 
  #OffsetY = 0 
  #element = null
  #button = null
  #label = null
  #dropTags = ""
  #parent = null
  #defaulttransforms = ["translate(0px,0px)","scale(1)","rotate(0deg)"]
  #enableEventButtonIds = []
  #cloneElems = {}
  enabled = {start:false,move:false,drop:false,enter:false,leave:false,over:false,end:false,cancel:false}
  constructor(element,button = element,label,dropTags,transforms = null){
    this.#setElement(element)
    this.#setButton(button)
    this.#setLabel(label)
    this.#setDropTags(dropTags)
    if(transforms) this.setTransforms(transforms)
    this.applyTransforms()
  }
  #setOffsetX(x){
    this.#OffsetX = x
  }
  getOffsetX(){
    return this.#OffsetX
  }
  #setOffsetY(y){
    this.#OffsetY = y
  }
  getOffsetY(){
    return this.#OffsetY
  }
  #setElement(element){
    if(element instanceof Element) this.#element = element
  }
  getElement(){
    return this.#element
  }
  #setButton(button){
    if(button instanceof Element) this.#button = button
  }
  getButton(){
    return this.#button
  }
  #setLabel(name){
    this.#label = name
  }
  getLabel(){
    return this.#label
  }
  #setDropTags(tags){
    this.#dropTags = tags
  }
  updateDropTags(newtags){
    this.#dropTags = newtags
  }
  getDropTags(){
    return this.#dropTags
  }
  #setparent(parent){
    this.#parent = parent
  }
  getparent(){
    return this.#parent
  }
  applyTransforms(){
    const transforms = this.getTransforms()
    const element = this.getElement()
    element.style.transform = transforms.join(" ")
  }
  setTransforms(transforms){
    this.#defaulttransforms = transforms
  }
  getTransforms(){
    return this.#defaulttransforms
  }
  updateEnableButtons(buttonId){
    let EnableButtons = this.getEnableButtons()
    if(!EnableButtons.includes(buttonId)) this.#enableEventButtonIds.push(buttonId)
  }
  removeEnableButton(buttonId){
    let EnableButtons = this.getEnableButtons()
    if(EnableButtons.includes(buttonId)){
      let index = EnableButtons.indexOf(buttonId)
      this.#enableEventButtonIds.splice(index,1)
    }    
  }
  getEnableButtons(){
    return [...this.#enableEventButtonIds]
  }
  getElementParent(element){
    return element instanceof Element ? element.parentNode : null
  }
  isValidEvent(data,type){
    if(!this.enabled[type]) return false
    if(!data.button.draggable) return false
    if(!data.button.classList.contains(data.label)) return false
    return true
  }
  getData(){
    const element = this.getElement()
    const button = this.getButton()
    const label = this.getLabel()
    const buttonIds = this.getEnableButtons()
    const parent = this.getElementParent(element)
    const cloneElems = this.#cloneElems
    const dropTags = this.getDropTags()
    return {element,button,label,buttonIds,parent,cloneElems,dropTags}
  }
  findCopyButton(root, rootCopy, target){
    const path = []
    for(let n = target; n !== root; n = n.parentNode) path.unshift(Array.prototype.indexOf.call(n.parentNode.children, n))
    return path.reduce((n,i) => n.children[i], rootCopy)
  }
  restoreElements(){
    let {elementCopy} = this.#cloneElems
    if(!elementCopy) return
    elementCopy.remove()
    this.getElement().style.opacity = "1"
    this.#cloneElems = {}
  }
  SecureDrag(){
    const items = ["-webkit-touch-callout","-webkit-user-drag","user-select","touch-action"]
    const button = this.getButton()
    const element = this.getElement()
    items.forEach(item =>{
      element.style.setProperty(item,"none")
      if(!(element === button)) button.style.setProperty(item,"none")                           
    })
  }
  #linear(str){
    const m = new DOMMatrix(str && str !== "none" ? str : "none")
    m.e = 0; m.f = 0
    return m
  }
  #transformList(){
    return this.getTransforms().filter(t => !t.trim().startsWith("translate")).join(" ")
  }
  #computeOffsets(element, button){
    const eRect = element.getBoundingClientRect()
    const bRect = button.getBoundingClientRect()
    const v = new DOMPoint((bRect.left + bRect.width / 2)  - (eRect.left + eRect.width / 2),(bRect.top  + bRect.height / 2) - (eRect.top  + eRect.height / 2))
    const A  = this.#linear(getComputedStyle(element).transform)
    const A2 = this.#linear(this.#transformList())
    let d = A.inverse().transformPoint(v)
    if(!Number.isFinite(d.x) || !Number.isFinite(d.y)) d = v
    const p = A2.transformPoint(d)
    this.#setOffsetX(element.offsetWidth  / 2 + p.x)
    this.#setOffsetY(element.offsetHeight / 2 + p.y)
  }
  #MoveElement(elementCopy, clientX, clientY){
    const x = clientX - this.#OffsetX
    const y = clientY - this.#OffsetY
    elementCopy.style.transform = `translate(${x}px, ${y}px) ${this.#transformList()}`
  }
  DragStart(e){
    let data = this.getData()
    data.button.classList.add(data.label)
    const validEvent = this.isValidEvent(data,"start")
    if(!validEvent) return
    if(!data.buttonIds.includes(e.button)) return 
    if(data.parent instanceof Element){
      let elementCopy = data.element.cloneNode(true);
      this.#computeOffsets(data.element, data.button)
      Object.assign(elementCopy.style,
        {position:"fixed", left:"0px", top:"0px",
          width:data.element.offsetWidth+"px", 
          height:data.element.offsetHeight+"px",
          transformOrigin:"50% 50%",
          boxSizing:"border-box", pointerEvents:"none", 
          zIndex:"9999", margin:"0"
        })
      data.element.style.opacity = "0.5"
      data.parent.appendChild(elementCopy)
      this.#setparent(data.parent)
      const buttonCopy = this.findCopyButton(data.element, elementCopy, data.button)
      elementCopy.querySelectorAll("[id]").forEach(n => n.removeAttribute("id"))
      if(data.element.id) elementCopy.id = `${data.element.id}-clone`
      elementCopy.setAttribute("inert","")
      elementCopy.setAttribute("aria-hidden","true")
      elementCopy.classList.add("responsive-clone")
      this.#cloneElems = {elementCopy,buttonCopy}
      data = this.getData()
      const x = Math.min(Math.max(e.clientX, 0), window.innerWidth)
      const y = Math.min(Math.max(e.clientY, 0), window.innerHeight)
      this.#MoveElement(elementCopy, x, y)
      return data.cloneElems       
    }
  }
  DragMove(e){
    const data = this.getData()
    const validEvent = this.isValidEvent(data,"move")
    if(!validEvent) return  
    const x = Math.min(Math.max(e.clientX, 0), window.innerWidth)
    const y = Math.min(Math.max(e.clientY, 0), window.innerHeight)
    const belowElement = document.elementFromPoint(e.clientX,e.clientY)
    const currOverElement = belowElement?.closest(data.dropTags) ?? null;
    this.#MoveElement(data.cloneElems.elementCopy, x, y)
    const prevOverElement = ResEvent.getOverElement()
    if(currOverElement !== prevOverElement){
      ResEvent.setOverElement(currOverElement)
      ResEvent.setEnterElement(currOverElement)
      ResEvent.setleaveElement(prevOverElement)
    }
    return data.cloneElems
  }
  Drop(e){
    const data = this.getData()
    const belowElement = document.elementFromPoint(e.clientX,e.clientY)
    if(belowElement == null) return
    const newParent = belowElement.closest(data.dropTags);
    this.restoreElements()
    const validEvent = this.isValidEvent(data,"drop")
    if(!validEvent) return
    if(!(newParent instanceof Element)) return 
    if(data.parent === newParent) return
    data.button.classList.remove(data.label)
    return {element:data.element,newParent}    
  }
  DragEnter(){
    const data = this.getData()
    const validEvent = this.isValidEvent(data,"enter")
    const Enterelement = ResEvent.getEnterElement() 
    ResEvent.setEnterElement(null)
    if(Enterelement == null || !validEvent) return
    return {Enterelement,EnterTargetElement:data.element}   
  }
  DragLeave(){
    const data = this.getData()
    const validEvent = this.isValidEvent(data,"leave")
    const Leaveelement = ResEvent.getleaveElement()
    ResEvent.setleaveElement(null)
    if(Leaveelement == null || !validEvent) return   
    return {Leaveelement,LeaveTargetElement:data.element}
  }
  Over(e){
    const data = this.getData()
    const validEvent = this.isValidEvent(data,"over")
    if(!validEvent) return
    const belowElement = document.elementFromPoint(e.clientX,e.clientY)
    if(belowElement == null) return
    const parent = belowElement.closest(data.dropTags);
    return {Overelement:data.element,parent}
  }
  DragEnd(e){
    const data = this.getData()
    const validEvent = this.isValidEvent(data,"end")
    if(!validEvent) return
    if(!data.buttonIds.includes(e.button)) return 
    const EndoverElement = ResEvent.getOverElement()
    return {Endelement:data.element,button:data.button,EndoverElement}
  }
  DragCancel(e){
    const data = this.getData()
    const validEvent = this.isValidEvent(data,"cancel")
    if(!validEvent) return
    if(!data.buttonIds.includes(e.button)) return 
    const belowElement = document.elementFromPoint(e.clientX,e.clientY)
    const newparent = belowElement?.closest(data.dropTags);    
    if(data.parent === newparent || newparent == null){
      const CanceloverElement = ResEvent.getOverElement()    
      this.restoreElements()
      data.button.classList.remove(data.label)
      return {Cancelelement:data.element,Cancelbutton:data.button,CanceloverElement}
    }
  }
}

const ResEvent = new ResponsiveEvent()