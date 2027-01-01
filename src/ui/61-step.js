/* 61-step.js — the whole project as one STEP file for other CAD programs (Gamyba → Atskiri failai).
   The solids are made in src/lib/step.js from the engine's own parts, so the boards, holes and cut-outs are those of the
   drawings and the programs; doors and drawers closed, without fittings. Nothing here changes the project. */
function nvStepModel() {
  var wt = worktopPieces(), F = window.DBFront;
  return DBStep.model({ proj: S.proj, infos: S._info || [], E: E, RM: window.DBRoom, name: S.proj.name || projName(), worktops: wt,
    color: function (m) { return F && F.matColor ? F.matColor(m, '#d9d6d0') : '#d9d6d0'; },
    words: { worktops: L('Stalviršiai', 'Worktops'), plinth: L('COKOLIS', 'PLINTH'), side: L('SONINE', 'SIDE-PANEL'), leg: L('KOJA', 'LEG'), rail: L('SKERSINIS', 'RAIL'), cabinet: L('Spintelė', 'Cabinet') } });
}
function nvStepText() { var m = nvStepModel(); return { m: m, text: m.model.groups.length ? DBStep.file(m.model, { file: projName() + '.step', by: '' }) : '' }; }
NVA.mstep = function () {
  if (!nvmPass()) return false;
  var r; try { r = nvStepText(); } catch (e) { if (window.console) console.error(e); toast(L('STEP failo padaryti nepavyko: ', 'The STEP file could not be made: ') + (e && e.message || e), true); return false; }
  if (!r.text) { toast(L('Nėra ką eksportuoti', 'There is nothing to export'), true); return false; }
  saveFile(projName() + '.step', r.text, 'application/step');
  var w = [], m = r.m; if (m.plain.length) w.push(L('be skylių ir išpjovų: ', 'without holes and cut-outs: ') + m.plain.slice(0, 4).join(', ') + (m.plain.length > 4 ? '…' : ''));
  else if (m.left) w.push(L('neparodyta skylių: ', 'holes not shown: ') + m.left);
  if (m.loose) w.push(L('neįdėta detalių be vietos spintelėje: ', 'parts without a place in the cabinet, not included: ') + m.loose);
  if (w.length) toast('STEP — ' + w.join(' · '), true);
  return false;
};
