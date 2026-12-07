"""Add the private Equipment Lab to an already built, disposable website preview."""
import argparse,os,shutil
from pathlib import Path
from install import install
def stage(site,package):
    source=package/'site/labs/equipment'
    target=site/'labs/equipment'
    if not (site/'labs/abx/index.html').is_file() or not (site/'labs/index.html').is_file():
        raise ValueError('Build the existing website first')
    if target.exists():
        raise FileExistsError('Use a fresh site build to avoid mixing releases')
    def link_or_copy(a,b):
        try:os.link(a,b)
        except OSError:shutil.copyfile(a,b)
    target.mkdir()
    # Immutable media only. Never include research, logs, approvals or unused routes.
    for folder,pattern in [('audio','*.flac'),('graphics','*.png')]:
        (target/folder).mkdir()
        for p in (source/folder).glob(pattern):
            link_or_copy(p,target/folder/p.name)
    shutil.copyfile(source/'catalog.json',target/'catalog.json')
    install(site,package/'inventory.json')
if __name__=='__main__':
    a=argparse.ArgumentParser(description=__doc__)
    a.add_argument('site',type=Path)
    a.add_argument('package',type=Path)
    args=a.parse_args()
    stage(args.site,args.package)
