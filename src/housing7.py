"""RX-5 housing reference CAD. Run with cadquery-ocp==7.7.2 and numpy.
Generates two STEP solids and appearance meshes for the in-browser model.
CAD coordinates in millimetres, +Z axial. Front cover seating face is Z15.
The stocked housing has an undersize register and no indexing holes.
All threads are represented by pilot geometry. Concept CAD only.
"""
from pathlib import Path
import io, math, struct, base64
import numpy as np
from OCP.BRepPrimAPI import BRepPrimAPI_MakeRevol as Rev, BRepPrimAPI_MakeCylinder as Cy
from OCP.BRepAlgoAPI import BRepAlgoAPI_Cut as Cut,BRepAlgoAPI_Fuse as Fuse
from OCP.BRepBuilderAPI import BRepBuilderAPI_MakePolygon as Poly, BRepBuilderAPI_MakeFace as Face
from OCP.BRepCheck import BRepCheck_Analyzer as Check
from OCP.BRepGProp import BRepGProp
from OCP.BRepMesh import BRepMesh_IncrementalMesh
from OCP.BRep import BRep_Tool
from OCP.TopExp import TopExp_Explorer
from OCP.TopoDS import TopoDS
from OCP.TopLoc import TopLoc_Location
from OCP.TopAbs import TopAbs_FACE,TopAbs_REVERSED,TopAbs_SOLID
from OCP.ShapeUpgrade import ShapeUpgrade_UnifySameDomain
from OCP.gp import gp_Pnt,gp_Dir,gp_Ax1,gp_Ax2
from OCP.STEPControl import STEPControl_Writer, STEPControl_AsIs
from OCP.GProp import GProp_GProps
from math import radians,cos,sin,pi
here=Path(__file__).resolve().parent
out=here/'assets'/'examples'
def polar(r,deg): return r*cos(radians(deg)),-r*sin(radians(deg))
def revolved(contour,xy=(0,0),start=0,span=360):
    a=Poly()
    x,y=xy
    for radius,z in contour:
        a.Add(gp_Pnt(x+radius*cos(radians(start)),y+radius*sin(radians(start)),z))
    a.Close()
    face=Face(a.Wire()).Face()
    return Rev(face,gp_Ax1(gp_Pnt(x,y,0),gp_Dir(0,0,1)),radians(span)).Shape()
def clean(a):
    u=ShapeUpgrade_UnifySameDomain(a,True,True,False)
    u.Build()
    return u.Shape()
def cut(a,obj):
    op=Cut(a,obj)
    assert op.IsDone()
    return op.Shape()
def housing():
    # Diametric lands at each end leave space for opposing soft jaws.
    path=[(58.35,-26),(59,-25.35),(59,-19.0),(58.4,-18.4),(58.4,-17.4)]
    for n in range(6):
        h=-17.4+n*4.15
        if n>0:path.append((58.4,h))
        path.extend([(57.95,h+.45),(57.35,h+.45),(57.15,h+.65),(57.15,h+2.4),
                     (57.35,h+2.6),(57.95,h+2.6),(58.4,h+3.05)])
    path+=[(58.4,7.8),(59,8.4),(59,14.25),(58.25,15),(48.5,15),(48,14.5),
           (48,-18),(16.3,-18),(16,-18.3),(16,-25.7),(16.3,-26),
           (20.8,-26),(21.1,-25.7),(21.1,-25.3),(22.5,-25.3),(22.5,-25.7),(22.8,-26),
           (44.2,-26),(44.5,-25.7),(44.5,-25.3),(47.0,-25.3),(47.0,-25.7),(47.3,-26)]
    s=revolved(path)
    for i in range(9):
        # M4 pilot drill and 0.30 mm chamfer on cover side
        p=polar(54,40*i)
        s=cut(s,revolved([(0,2),(1.7,2),(1.7,14.7),(2,15),(2,16),(0,16)],p))
        # Mounting pilot on opposite face. Keep the web behind the machined seat.
        s=cut(s,revolved([(0,-27),(2.5,-27),(2.5,-26),(2.1,-25.6),(2.1,-16),(0,-16)],p))
        # Back web pockets leave 3.5 mm material below the ring land.
        a=40*i+15
        pocket=revolved([(26,-27),(41,-27),(41,-21.5),(26,-21.5)],start=a,span=10)
        for th in [a,a+10]:
            x,y=polar(33.5,-th)
            cap=Cy(gp_Ax2(gp_Pnt(x,y,-27),gp_Dir(0,0,1)),7.5,5.5).Shape()
            pocket=Fuse(pocket,cap).Shape()
        s=cut(s,clean(pocket))
    return clean(s)
def finish(s):
    s=cut(s,revolved([(0,-18),(48.5,-18),(48.5,14.5),(49,15),(49,16),(0,16)]))
    for i in range(3):
        s=cut(s,revolved([(0,9),(1.5,9),(1.5,14.85),(1.65,15),(1.65,16),(0,16)],polar(54,20+i*120)))
    return clean(s)
def solid(s,filename):
    assert Check(s).IsValid()
    exp=TopExp_Explorer(s,TopAbs_SOLID)
    assert exp.More()
    obj=exp.Current()
    exp.Next()
    assert not exp.More()
    props=GProp_GProps()
    BRepGProp.VolumeProperties_s(obj,props)
    print('CAD',filename,props.Mass(),props.Mass()*.0027)
    w=STEPControl_Writer();w.Transfer(obj,STEPControl_AsIs);w.Write(str(out/filename))
    return props.Mass()
def tessellate(s):
    mesh=BRepMesh_IncrementalMesh(s,.023,False,.13,True)
    mesh.Perform()
    assert mesh.IsDone()
    exp=TopExp_Explorer(s,TopAbs_FACE)
    chunks={}
    while exp.More():
        pts=[];tri=[]
        face=TopoDS.Face_s(exp.Current())
        loc=TopLoc_Location()
        data=BRep_Tool.Triangulation_s(face,loc)
        tf=loc.Transformation()
        assert data is not None
        off=len(pts)
        for i in range(1,data.NbNodes()+1):
            v=data.Node(i).Transformed(tf)
            pts.append((v.X(),v.Z(),-v.Y()))
        rev=face.Orientation()==TopAbs_REVERSED
        for i in range(1,data.NbTriangles()+1):
            a,b,c=[off+x-1 for x in data.Triangle(i).Get()]
            tri.append((a,c,b) if rev else (a,b,c))
        key=(tuple(pts),tuple(tri))
        assert key not in chunks
        chunks[key]=(pts,tri)
        exp.Next()
    return chunks

def pack(chunks):
    pts=[];tri=[]
    for (vp,fi) in chunks:
        start=len(pts)
        pts.extend(vp)
        tri.extend((i+start,j+start,k+start) for i,j,k in fi)
    print('Mesh',len(pts),len(tri))
    assert len(pts)<65536
    q=np.rint(np.asarray(pts)*500).astype('<i2')
    q=np.diff(q,axis=0,prepend=np.zeros((1,3),dtype='<i2')).astype('<i2')
    f=np.diff(np.asarray(tri,dtype='<i4').reshape(-1),prepend=0).astype('<i2')
    payload=bytearray(struct.pack('<II',len(pts),len(tri)))
    for v in np.concatenate([q.flatten(),f.flatten()]).tolist():
        u=2*v if v>=0 else -2*v-1
        while u>=128:
            payload.append((u&127)|128)
            u>>=7
        payload.append(u)
    return base64.b64encode(payload).decode()
if __name__=='__main__':
    base=housing()
    final=finish(base)
    vb=solid(base,'RX-5-base.step')
    vf=solid(final,'RX-5.step')
    print('Removed',vb-vf,'mm3',(vb-vf)*.0027,'g')
    a=tessellate(base);b=tessellate(final)
    encoded={'common':pack([v for k,v in a.items() if k in b]),
             'base':pack([v for k,v in a.items() if k not in b]),
             'final':pack([v for k,v in b.items() if k not in a])}
    with open(here/'housing7-data.js','w') as file:
        print('// Generated by housing7.py. Delta-encoded per-face CAD tessellation.',file=file)
        for key,data in encoded.items():
            print("export const "+key+"='"+data+"';",file=file)
