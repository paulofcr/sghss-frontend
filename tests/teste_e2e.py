# Testes ponta a ponta (Playwright). Uso: pip install playwright && playwright install chromium && python teste_e2e.py [URL]
import os; os.makedirs("resultados", exist_ok=True)
import json, os
from playwright.sync_api import sync_playwright
import sys
URL=sys.argv[1] if len(sys.argv)>1 else "https://paulofcr.github.io/sghss-frontend/"
R={}
def menu(page): return [b.inner_text() for b in page.query_selector_all("#menu button")]
with sync_playwright() as p:
    b=p.chromium.launch(); R["browser"]="Chromium "+b.version
    errs=[]
    def newpage(w=1280,h=800):
        ctx=b.new_context(viewport={"width":w,"height":h}); pg=ctx.new_page()
        pg.on("console",lambda m: errs.append(m.text) if m.type=="error" else None)
        pg.on("pageerror",lambda e: errs.append(str(e)))
        return ctx,pg
    # CT01
    exp={"paciente":["Dashboard","Meu histórico","Meus dados","Agenda","Telemedicina"],
         "profissional":["Dashboard","Pacientes","Agenda","Telemedicina","Internações"],
         "admin":["Dashboard","Pacientes","Agenda","Internações","Administração"]}
    ct01={}
    for perfil,ex in exp.items():
        ctx,pg=newpage(); pg.goto(URL)
        if perfil=="paciente": pg.screenshot(path="resultados/login.png")
        pg.select_option("#perfil",perfil); pg.click("#formLogin button")
        got=menu(pg); ok=got==ex
        for item in got:
            pg.click(f"#menu button:text-is('{item}')")
            if pg.inner_text("#titulo")!=item: ok=False
            nm={"Dashboard":"dashboard","Meu histórico":"historico","Meus dados":"cadastro","Pacientes":"pacientes","Agenda":"agenda","Telemedicina":"telemedicina","Internações":"internacoes","Administração":"admin"}[item]
            pg.screenshot(path=f"resultados/{perfil}_{nm}.png")
        ct01[perfil]=ok; ctx.close()
    R["CT01"]=ct01; R["console_errors"]=len(errs)
    # CT02
    ctx,pg=newpage(); pg.goto(URL); pg.select_option("#perfil","paciente"); pg.click("#formLogin button")
    pg.click("#menu button:text-is('Agenda')")
    n0=pg.locator("tbody tr").count()
    pg.fill("input[name=data]","2030-01-15"); pg.fill("input[name=hora]","14:00"); pg.click("form[data-f=age] button")
    n1=pg.locator("tbody tr").count(); aviso=pg.inner_text("#aviso")
    pg.reload(); pg.click("#menu button:text-is('Agenda')") if pg.is_visible("#menu") else None
    n2=pg.locator("tbody tr").count()
    pg.click("button[data-cancel]:last-of-type") if False else None
    btn=pg.locator("button[data-cancel]").last; btn.click()
    cancel_txt=pg.inner_text("#aviso"); sit=pg.locator("tbody tr").last.inner_text()
    R["CT02"]={"antes":n0,"apos_agendar":n1,"aviso":aviso,"apos_reload":n2,"aviso_cancel":cancel_txt,"ultima_linha":sit.replace("\t"," ")}
    ctx.close()
    # CT03
    ctx,pg=newpage(); pg.goto(URL); pg.select_option("#perfil","profissional"); pg.click("#formLogin button")
    pg.click("#menu button:text-is('Telemedicina')"); pg.click("button[data-tele='1']")
    st1=pg.inner_text("#vst"); pg.fill("textarea[name=pront]","Paciente estável <b>teste</b>"); pg.fill("textarea[name=rec]","Dipirona 500 mg")
    pg.click("form[data-f=pront] button"); av=pg.inner_text("#aviso"); pg.screenshot(path="resultados/profissional_tele_ok.png")
    html_inj = pg.evaluate("document.querySelectorAll('#tela b').length")
    pg.click("#sair"); pg.wait_for_load_state()
    pg.select_option("#perfil","paciente"); pg.click("#formLogin button"); pg.click("#menu button:text-is('Meu histórico')")
    hist=pg.inner_text("#tela"); R["CT03"]={"sala":st1,"aviso":av,"no_historico":"Paciente estável" in hist and "Dipirona" in hist,"tags_html_interpretadas":html_inj}
    ctx.close()
    # CT04
    ctx,pg=newpage(); pg.goto(URL); pg.keyboard.press("Tab"); skip=pg.evaluate("document.activeElement.className")
    pg.select_option("#perfil","admin"); pg.click("#formLogin button")
    pg.click("#menu button:text-is('Pacientes')")
    cap=pg.locator("table caption").count(); th=pg.locator("th[scope=col]").count(); thall=pg.locator("th").count()
    live=pg.locator("[aria-live]").count()
    pg.keyboard.press("Tab"); foc=pg.evaluate("(()=>{const e=document.activeElement;const s=getComputedStyle(e);return s.outlineStyle+' '+s.outlineWidth})()")
    btns=pg.evaluate("[...document.querySelectorAll('#menu li')].every(li=>li.firstElementChild.tagName==='BUTTON')")
    R["CT04"]={"primeiro_tab":skip,"caption":cap,"th_scope":f"{th}/{thall}","aria_live":live,"menu_so_botoes":btns,"foco_outline":foc}
    ctx.close()
    # CT05
    r5={}
    for w,h in ((375,740),(768,1024),(1280,800)):
        ctx,pg=newpage(w,h); pg.goto(URL); pg.select_option("#perfil","admin"); pg.click("#formLogin button")
        ov={}
        for item in ["Pacientes","Agenda","Internações","Administração"]:
            if w<=768:
                pg.click("#menuBtn"); 
            pg.click(f"#menu button:text-is('{item}')")
            ov[item]=pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth")
        r5[w]=all(ov.values())
        if w==375:
            pg.click("#menuBtn"); pg.screenshot(path="resultados/mobile_menu.png")
            pg.keyboard.press("Escape"); r5["esc_fecha_menu"]=not pg.evaluate("document.getElementById('sidebar').classList.contains('active')")
            pg.click("#menuBtn"); pg.click("#menu button:text-is('Internações')"); pg.screenshot(path="resultados/mobile_internacoes.png")
        ctx.close()
    R["CT05"]=r5
    # Desempenho
    ctx,pg=newpage(); pg.goto(URL); t=pg.evaluate("(()=>{const n=performance.getEntriesByType('navigation')[0];return [Math.round(n.domContentLoadedEventEnd),Math.round(n.loadEventEnd)]})()")
    R["perf_ms"]=t; ctx.close()
    # Leitos + leito foco
    ctx,pg=newpage(); pg.goto(URL); pg.select_option("#perfil","profissional"); pg.click("#formLogin button"); pg.click("#menu button:text-is('Internações')")
    a=pg.locator("button[data-lei='1']").inner_text(); pg.click("button[data-lei='1']"); c=pg.locator("button[data-lei='1']").inner_text()
    foc=pg.evaluate("document.activeElement.dataset.lei"); R["leitos"]={"antes":a.replace("\n"," "),"depois":c.replace("\n"," "),"foco_no_leito":foc}
    ctx.close(); R["console_errors"]=len(errs); R["errs"]=errs[:3]
    b.close()
R["tamanho_bytes"]={f:os.path.getsize("site/"+f) for f in ("index.html","script.js","style.css")}
print(json.dumps(R,ensure_ascii=False,indent=1)); json.dump(R,open("results.json","w"),ensure_ascii=False)
