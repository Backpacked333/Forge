"""Rebuild the browser's small shape model with Python, sklearn and Node.
Run python3 train-form.py from src after npm install. No imported CAD files or
customer data are used. Labels are known from synthetic generator families.
An in-distribution random split tests implementation and synthetic fit only.
Novel topology, nonrigid assemblies and real process capability are untested.
"""
from pathlib import Path
import json, subprocess, os
for name in ('OMP_NUM_THREADS','VECLIB_MAXIMUM_THREADS','OPENBLAS_NUM_THREADS'):
    os.environ[name]='1'
import numpy as np
from sklearn.neural_network import MLPClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import confusion_matrix
out=Path('form-weights.js')
if not out.exists():
    out.write_text('export const model={};\n')
samples=[json.loads(v) for v in subprocess.check_output(['node','test-form.mjs','--generate','640'],text=True).splitlines()]
names=['thinness','slenderness','fill','compactness','planar','orthogonal','rotational','extruded','surfaceRatio','contact']
X=np.array([[f[name] for name in names] for k,f in samples])
y=np.array([k for k,f in samples])
Xtr,Xte,ytr,yte=train_test_split(X,y,random_state=39,stratify=y,test_size=.2)
scale=StandardScaler().fit(Xtr)
clf=MLPClassifier(hidden_layer_sizes=(15,9),solver='adam',activation='relu',alpha=.07,random_state=921,learning_rate_init=.007,max_iter=500,tol=1e-5,n_iter_no_change=40)
clf.fit(scale.transform(Xtr),ytr)
pred=clf.predict(scale.transform(Xte))
keys=clf.classes_.tolist()
info=dict(trainCount=len(ytr),testCount=len(yte),accuracy=float(np.mean(pred==yte)),dataset='Synthetic parametric parts',architecture='10-15-9-4')
print(keys,info,confusion_matrix(yte,pred,labels=keys),sep='\n')
ar=lambda x:x.round(8).tolist()
model=dict(keys=keys,names=names,mean=ar(scale.mean_),scale=ar(scale.scale_),layers=[dict(w=ar(m),b=ar(b)) for m,b in zip(clf.coefs_,clf.intercepts_)],info=info)
out.write_text('// Generated with train-form.py using synthetic parts only.\nexport const model='+json.dumps(model,separators=(',',':'))+';\n')
