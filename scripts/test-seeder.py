import json, subprocess, tempfile, pathlib
root=pathlib.Path(__file__).resolve().parent.parent
import os
os.chdir(root)
original=json.loads((root/'scripts/curriculum.json').read_text())
cmd=['node','--experimental-strip-types','scripts/seed-lessons.ts']
with tempfile.TemporaryDirectory() as tmp:
 tmp=pathlib.Path(tmp)
 p=subprocess.run(cmd+['--offline','--output',str(tmp/'seed.sql')],capture_output=True,text=True)
 assert p.returncode==0, p.stderr
 assert (tmp/'seed.sql').read_bytes()==(root/'supabase/seed.sql').read_bytes()
 sql=(tmp/'seed.sql').read_text()
 assert 'jsonb_array_elements($syntaxlab_data$' in sql
 assert 'returning id into saved_lesson_id' in sql
 assert "values (saved_lesson_id,lesson_data->'quizzes')" in sql
 assert 'delete from' not in sql.lower()
 for label, mutate in [
 ('wrong video',lambda d:d[0].update(video_start_sec=99)),
 ('missing lesson',lambda d:d.pop()),
 ('invalid answer',lambda d:d[0]['quizzes'][0].update(answer=99)),
 ('interactive input',lambda d:d[0]['challenge'].update(starter_code='def welcome():\n    return input()\n')),
 ('inconsistent assert',lambda d:d[0]['challenge'].update(test_code='assert welcome() == "wrong"\n')),
 ]:
  data=json.loads(json.dumps(original));mutate(data)
  source=tmp/'invalid.json';source.write_text(json.dumps(data))
  target=tmp/'unchanged.sql';target.write_text('unchanged')
  result=subprocess.run(cmd+['--input',str(source),'--output',str(target)],capture_output=True,text=True)
  assert result.returncode!=0,label
  assert target.read_text()=='unchanged',label
  print('Rejected:',label)
 print('Verified deterministic SQL, private quizzes for all lessons, preserved progress, and failure-before-write.')
