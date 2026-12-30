import subprocess,os
dst='C:\\Users\\Mohamed shalpy\\Desktop\\المشاريع البرمجية\\جديدة\\المهندس — متجر الاشتراكات\\نسخة الهجرة إلى Neon'
log=open(os.path.join(dst,'neon-build.log'),'w',encoding='utf-8')
r=subprocess.run(['npm.cmd','run','build:next'],cwd=dst,stdout=log,stderr=subprocess.STDOUT)
log.write('\nBUILD_EXIT='+str(r.returncode));log.close()
